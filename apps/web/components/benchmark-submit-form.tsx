"use client";

import { useState } from "react";
import type { BenchmarkDomain, BenchmarkSummary } from "@/lib/benchmarks";

type SubmitState = { kind: "idle" | "sending" | "success" | "error"; message?: string; token?: string; reference?: string };

export function BenchmarkSubmitForm({
  domains,
  benchmarks,
  turnstileSiteKey,
}: {
  domains: BenchmarkDomain[];
  benchmarks: BenchmarkSummary[];
  turnstileSiteKey?: string;
}) {
  const [state, setState] = useState<SubmitState>({ kind: "idle" });
  const [lookup, setLookup] = useState("");
  const [lookupState, setLookupState] = useState<{ kind: "idle" | "loading" | "success" | "error"; message?: string }>({ kind: "idle" });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState({ kind: "sending" });
    try {
      const response = await fetch("/api/benchmarks/submit", { method: "POST", body: new FormData(form) });
      const payload = (await response.json()) as { error?: string; token?: string; reference?: string };
      if (!response.ok) {
        setState({ kind: "error", message: payload.error ?? "The submission could not be accepted." });
        return;
      }
      setState({ kind: "success", token: payload.token, reference: payload.reference });
      form.reset();
    } catch {
      setState({ kind: "error", message: "The submission could not be accepted." });
    }
  }

  async function lookupStatus(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLookupState({ kind: "loading" });
    const response = await fetch(`/api/benchmarks/submission-status?token=${encodeURIComponent(lookup)}`, { cache: "no-store" });
    const payload = (await response.json()) as { error?: string; status?: string; model?: string };
    if (!response.ok) {
      setLookupState({ kind: "error", message: payload.error ?? "No submission matches that private token." });
      return;
    }
    setLookupState({ kind: "success", message: `${payload.model ?? "Submission"} is currently ${payload.status ?? "received"}.` });
  }

  if (state.kind === "success") {
    return (
      <div className="rounded-lg border border-line bg-white p-6">
        <p className="text-lg font-semibold text-ink">Submission received</p>
        <p className="mt-2 text-sm text-ink-muted">
          Reference: <strong>{state.reference}</strong>
        </p>
        <p className="mt-4 text-sm text-ink-muted">
          Keep this private status token. It is the only way to look up this submission:
        </p>
        <code className="mt-2 block break-all rounded-md bg-muted p-3 text-sm">{state.token}</code>
        <button className="mt-5 rounded-md border border-line px-4 py-2 text-sm font-semibold" type="button" onClick={() => setState({ kind: "idle" })}>
          Submit another model
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <form onSubmit={submit} className="grid gap-4 rounded-lg border border-line bg-white p-6 md:grid-cols-2" encType="multipart/form-data">
        <p className="md:col-span-2 text-sm text-ink-muted">Required fields are marked with an asterisk. Evaluation runs only on ISCF; nothing runs on the web or Supabase compute.</p>
        <label className="text-sm font-medium">Model name *<input required name="model_name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <label className="text-sm font-medium">Model version *<input required name="model_version" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <label className="text-sm font-medium">Developer *<input required name="developer" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <label className="text-sm font-medium">Model type *<input required name="model_type" className="mt-1 w-full rounded-md border border-line px-3 py-2" placeholder="Scientific model, agent, workflow" /></label>
        <label className="text-sm font-medium">License<input name="license" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <label className="text-sm font-medium">Contact email *<input required type="email" name="contact_email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <label className="text-sm font-medium md:col-span-2">API endpoint (HTTPS)<input type="url" name="api_endpoint" className="mt-1 w-full rounded-md border border-line px-3 py-2" placeholder="https://" /></label>
        <label className="text-sm font-medium md:col-span-2">Or artifact upload (private, scanned before storage)<input type="file" name="artifact" accept=".pdf,.zip,.tar.gz,.tgz" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <label className="text-sm font-medium md:col-span-2">Capabilities<textarea name="capabilities" rows={3} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <fieldset className="md:col-span-2">
          <legend className="text-sm font-medium">Domains</legend>
          <div className="mt-2 flex flex-wrap gap-4">
            {domains.map((domain) => (
              <label key={domain.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="domain_ids" value={domain.id} />
                {domain.name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="md:col-span-2">
          <legend className="text-sm font-medium">Benchmarks to evaluate</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {benchmarks.map((benchmark) => (
              <label key={benchmark.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="benchmark_ids" value={benchmark.id} />
                {benchmark.name}
              </label>
            ))}
          </div>
          {benchmarks.length === 0 ? <p className="mt-2 text-sm text-ink-muted">No published benchmark is available yet.</p> : null}
        </fieldset>
        <label className="hidden" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        <label className="flex items-start gap-2 text-sm md:col-span-2">
          <input required type="checkbox" name="consent" value="true" className="mt-1" />
          <span>I consent to InnovaSci processing this submission for scientific evaluation and contacting me about it.</span>
        </label>
        {turnstileSiteKey ? <div className="cf-turnstile md:col-span-2" data-sitekey={turnstileSiteKey} /> : null}
        {state.kind === "error" ? <p role="alert" className="md:col-span-2 rounded-md bg-red-50 p-3 text-sm text-red-800">{state.message}</p> : null}
        <div className="md:col-span-2">
          <button disabled={state.kind === "sending"} className="rounded-md bg-brand-deep px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-electric disabled:opacity-60" type="submit">
            {state.kind === "sending" ? "Submitting…" : "Submit model"}
          </button>
        </div>
      </form>

      <form onSubmit={lookupStatus} className="rounded-lg border border-line bg-muted p-6">
        <h2 className="text-lg font-semibold">Check a submission</h2>
        <p className="mt-1 text-sm text-ink-muted">Enter the private status token returned when the model was submitted.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <label className="min-w-64 flex-1 text-sm font-medium">Private token<input value={lookup} onChange={(event) => setLookup(event.target.value)} className="mt-1 w-full rounded-md border border-line px-3 py-2" required /></label>
          <button className="mt-6 h-10 rounded-md border border-line bg-white px-4 text-sm font-semibold" type="submit">Check status</button>
        </div>
        {lookupState.kind !== "idle" ? <p role="status" className="mt-3 text-sm">{lookupState.message}</p> : null}
      </form>
    </div>
  );
}
