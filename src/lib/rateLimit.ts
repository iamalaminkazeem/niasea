import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "./supabase/admin";

async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

/**
 * Returns true if the request is allowed, false if the caller has done it too often.
 * Counts per visitor IP (and optionally per value such as an email, stored only as a hash).
 * If the database check itself fails, it lets the request through so real customers are never locked out.
 */
export async function allow(name: string, limit: number, windowSeconds: number, subject?: string): Promise<boolean> {
  try {
    const who = subject ? createHash("sha256").update(subject.toLowerCase()).digest("hex").slice(0, 24) : await clientIp();
    const { data, error } = await createAdminClient().rpc("rate_limit_hit", {
      p_key: `${name}:${who}`,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) return true;
    return data !== false;
  } catch {
    return true;
  }
}