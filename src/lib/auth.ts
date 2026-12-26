import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const NAME = "t_admin";
const HOURS = 8;

export const adminConfigured = () =>
  (process.env.ADMIN_PASSWORD?.length ?? 0) >= 12 && (process.env.ADMIN_SECRET?.length ?? 0) >= 32;

// The password is part of the signature, so changing it ends all sessions.
const sign = (value: string) =>
  createHmac("sha256", `${process.env.ADMIN_SECRET}:${process.env.ADMIN_PASSWORD}`).update(value).digest("hex");

const same = (a: string, b: string) => {
  const x = Buffer.from(sign(a));
  const y = Buffer.from(sign(b));
  return timingSafeEqual(x, y);
};

export const passwordMatches = (input: string) => adminConfigured() && same(input, process.env.ADMIN_PASSWORD!);

export async function startSession() {
  const expires = String(Date.now() + HOURS * 3600_000);
  (await cookies()).set(NAME, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(NAME);
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const [expires, signature] = (await cookies()).get(NAME)?.value.split(".") ?? [];
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  const expected = sign(expires);
  return signature.length === expected.length && timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}
