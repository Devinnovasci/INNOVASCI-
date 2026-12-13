/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type LooseClient = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => any; storage: any };

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function bucket(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const salt = process.env.SUBMISSION_SALT ?? "innovasci-submission-bucket";
  return createHash("sha256").update(`${ip}|${salt}`).digest("hex");
}

async function turnstileOk(request: NextRequest, token: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY ?? process.env.TURNSTILE_SECRET;
  if (!secret) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) body.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return false;
  const result = (await response.json()) as { success?: boolean };
  return result.success === true;
}

async function scanFile(file: File): Promise<"clean" | "failed"> {
  const endpoint = process.env.SCAN_UPLOAD_URL;
  if (!endpoint) return "failed";
  const body = new FormData();
  body.set("file", file);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: process.env.SCAN_UPLOAD_TOKEN ? { authorization: `Bearer ${process.env.SCAN_UPLOAD_TOKEN}` } : undefined,
    body,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) return "failed";
  const result = (await response.json()) as { status?: string };
  return result.status === "clean" ? "clean" : "failed";
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  }

  if (text(form, "website")) return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  if (text(form, "consent") !== "true") return NextResponse.json({ error: "Consent is required" }, { status: 400 });
  if (!(await turnstileOk(request, text(form, "cf-turnstile-response")))) {
    return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  }

  const modelName = text(form, "model_name").slice(0, 200);
  const modelVersion = text(form, "model_version").slice(0, 100);
  const developer = text(form, "developer").slice(0, 200);
  const modelType = text(form, "model_type").slice(0, 100);
  const email = text(form, "contact_email").toLowerCase();
  const endpoint = text(form, "api_endpoint");
  const artifactValue = form.get("artifact");
  const artifact = artifactValue && typeof artifactValue === "object" && "arrayBuffer" in artifactValue ? (artifactValue as File) : null;

  if (!modelName || !modelVersion || !developer || !modelType) {
    return NextResponse.json({ error: "Model name, version, developer and type are required" }, { status: 400 });
  }
  if (!EMAIL.test(email)) return NextResponse.json({ error: "A valid contact email is required" }, { status: 400 });
  if (endpoint && !endpoint.startsWith("https://")) return NextResponse.json({ error: "API endpoint must use HTTPS" }, { status: 400 });
  if (!endpoint && !artifact) return NextResponse.json({ error: "Provide an HTTPS API endpoint or an artifact" }, { status: 400 });
  if (artifact && artifact.size > 25 * 1024 * 1024) return NextResponse.json({ error: "Artifact is too large" }, { status: 400 });

  const domainIds = form.getAll("domain_ids").filter((value): value is string => typeof value === "string" && UUID.test(value));
  const benchmarkIds = form.getAll("benchmark_ids").filter((value): value is string => typeof value === "string" && UUID.test(value));

  try {
    const supabase = createServiceClient() as unknown as LooseClient;
    const allowed = await supabase.rpc("consume_rate_limit", {
      p_bucket: `benchmark-submit:${bucket(request)}`,
      p_limit: 5,
      p_window_seconds: 3600,
    });
    if (allowed.error || !allowed.data) return NextResponse.json({ error: "Too many submissions. Try again later." }, { status: 429 });

    let artifactPath: string | null = null;
    if (artifact) {
      if (!["application/pdf", "application/zip", "application/gzip", "application/x-tar"].includes(artifact.type)) {
        return NextResponse.json({ error: "Unsupported artifact type" }, { status: 400 });
      }
      const scan = await scanFile(artifact);
      if (scan !== "clean") return NextResponse.json({ error: "Artifact scanning is unavailable or failed. The file was not stored." }, { status: 400 });
      artifactPath = `benchmarks/${randomBytes(16).toString("hex")}/${artifact.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const upload = await supabase.storage.from("submissions").upload(artifactPath, await artifact.arrayBuffer(), { contentType: artifact.type, upsert: false });
      if (upload.error) return NextResponse.json({ error: "Artifact could not be stored" }, { status: 500 });
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const submission = await supabase.from("model_submissions").insert({
      model_name: modelName,
      model_version: modelVersion,
      developer,
      model_type: modelType,
      api_endpoint: endpoint || null,
      artifact_path: artifactPath,
      license: text(form, "license").slice(0, 200) || null,
      domain_ids: domainIds,
      capabilities: text(form, "capabilities").slice(0, 4000) || null,
      contact_email: email,
      consent_given: true,
      status: "received",
      status_token_hash: tokenHash,
    }).select("id").single();
    if (submission.error) return NextResponse.json({ error: "Submission could not be stored" }, { status: 500 });

    if (benchmarkIds.length > 0) {
      const publicBenchmarks = await supabase.from("v_public_benchmarks").select("id").in("id", benchmarkIds);
      if (publicBenchmarks.error) return NextResponse.json({ error: "Benchmark selection could not be validated" }, { status: 500 });
      const validIds = (publicBenchmarks.data ?? []).map((row: { id: string }) => row.id);
      if (validIds.length !== benchmarkIds.length) return NextResponse.json({ error: "A selected benchmark is not public" }, { status: 400 });
      await supabase.from("submission_benchmarks").insert(validIds.map((benchmarkId: string) => ({ submission_id: submission.data.id, benchmark_id: benchmarkId })));
      await supabase.from("evaluation_jobs").insert(validIds.map((benchmarkId: string) => ({ submission_id: submission.data.id, benchmark_id: benchmarkId, stage: "security_validation", state: "queued" })));
    }

    return NextResponse.json({
      token,
      reference: `MODEL-${String(submission.data.id).slice(0, 8).toUpperCase()}`,
      status: "received",
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Submission could not be accepted" }, { status: 500 });
  }
}
