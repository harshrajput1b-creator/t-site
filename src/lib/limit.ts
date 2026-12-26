import "server-only";
import { headers } from "next/headers";

// Per-server-instance throttle. Add your host's firewall rules for stronger protection.
const hits = new Map<string, number[]>();

export async function allowed(action: string, max: number, minutes: number) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const key = `${action}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < minutes * 60_000);
  if (recent.length >= max) return false;
  if (hits.size > 5000) hits.clear();
  hits.set(key, [...recent, now]);
  return true;
}
