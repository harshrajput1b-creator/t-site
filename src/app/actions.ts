"use server";

import { randomUUID } from "crypto";
import { getEnquiries, saveEnquiries } from "@/lib/store";
import { allowed } from "@/lib/limit";
import type { FormState } from "@/lib/types";

export async function sendEnquiry(_: FormState, form: FormData): Promise<FormState> {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  if (get("company")) return { message: "Thank you. Your enquiry has been sent." }; // honeypot
  const name = get("name").slice(0, 100);
  const email = get("email").slice(0, 200);
  const message = get("message").slice(0, 3000);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || message.length < 10)
    return { error: "Add your name, a valid email and a message of at least 10 characters." };
  if (!(await allowed("enquiry", 3, 10))) return { error: "Too many enquiries. Please try again in a few minutes." };
  try {
    const list = await getEnquiries();
    await saveEnquiries([{ id: randomUUID(), name, email, message, at: new Date().toISOString() }, ...list].slice(0, 200));
  } catch {
    return { error: "Your enquiry could not be saved. Please email instead." };
  }
  return { message: "Thank you. Your enquiry has been sent." };
}
