import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@innovasci/db/service";

const SIGN_IN_WINDOW_SECONDS = 15 * 60;
const SIGN_IN_IP_LIMIT = 10;
const SIGN_IN_EMAIL_LIMIT = 20;
const SIGN_IN_PAIR_LIMIT = 10;

const MFA_WINDOW_SECONDS = 10 * 60;
const MFA_USER_LIMIT = 10;
const MFA_IP_LIMIT = 20;

function digest(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "innovasci-admin";
  return createHash("sha256").update(`${salt}|${value}`).digest("hex");
}

async function clientIp(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-vercel-forwarded-for") ?? requestHeaders.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "unknown";
}

async function consume(bucket: string, limit: number, windowSeconds: number): Promise<boolean> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_bucket: bucket,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error(`Admin rate limit check failed: ${error.message}`);
    return false;
  }
  return data === true;
}

export async function consumeSignInRateLimit(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const ip = await clientIp();
  const checks = [
    [`admin-signin:ip:${digest(ip)}`, SIGN_IN_IP_LIMIT, SIGN_IN_WINDOW_SECONDS],
    [`admin-signin:email:${digest(normalized)}`, SIGN_IN_EMAIL_LIMIT, SIGN_IN_WINDOW_SECONDS],
    [`admin-signin:pair:${digest(`${ip}|${normalized}`)}`, SIGN_IN_PAIR_LIMIT, SIGN_IN_WINDOW_SECONDS],
  ] as const;

  // One round trip instead of three: the buckets are independent counters.
  const results = await Promise.all(checks.map(([bucket, limit, windowSeconds]) => consume(bucket, limit, windowSeconds)));
  return results.every(Boolean);
}

export async function consumeMfaRateLimit(userId: string): Promise<boolean> {
  const ip = await clientIp();
  const checks = [
    [`admin-mfa:user:${digest(userId)}`, MFA_USER_LIMIT, MFA_WINDOW_SECONDS],
    [`admin-mfa:ip:${digest(ip)}`, MFA_IP_LIMIT, MFA_WINDOW_SECONDS],
  ] as const;

  const results = await Promise.all(checks.map(([bucket, limit, windowSeconds]) => consume(bucket, limit, windowSeconds)));
  return results.every(Boolean);
}
