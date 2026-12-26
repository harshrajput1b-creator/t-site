"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/auth";
import { allowed } from "@/lib/limit";
import { getContent, getEnquiries, saveContent, saveEnquiries } from "@/lib/store";
import { youtubeId } from "@/lib/format";
import type { Content, FormState } from "@/lib/types";

const text = (form: FormData, key: string, max = 200) => String(form.get(key) ?? "").trim().slice(0, max);
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export async function login(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allowed("login", 5, 15))) return { error: "Too many attempts. Try again in 15 minutes." };
  if (!passwordMatches(String(form.get("password") ?? ""))) return { error: "That password is not correct." };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin");
}

async function update(change: (content: Content) => void) {
  const content = await getContent();
  change(content);
  await saveContent(content);
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function saveVideo(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(form, "id") || randomUUID();
  const video = {
    id,
    youtubeId: youtubeId(text(form, "url")) ?? "",
    title: text(form, "title"),
    description: text(form, "description", 2000),
    date: text(form, "date"),
    category: text(form, "category", 40),
    featured: form.get("featured") === "on",
  };
  if (!video.youtubeId) return { error: "Paste a YouTube link or an 11-character video ID." };
  if (!video.title || !video.category || !isDate(video.date)) return { error: "Add a title, category and date." };
  await update((c) => {
    if (video.featured) c.videos.forEach((v) => (v.featured = false));
    c.videos = [video, ...c.videos.filter((v) => v.id !== id)].sort((a, b) => b.date.localeCompare(a.date));
  });
  return { message: "Video saved. It is live on the site." };
}

export async function saveNote(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(form, "id") || randomUUID();
  const note = {
    id,
    title: text(form, "title"),
    kind: text(form, "kind", 40),
    date: text(form, "date"),
    body: text(form, "body", 8000),
  };
  if (!note.title || !note.kind || !note.body || !isDate(note.date)) return { error: "Fill in every field." };
  await update((c) => {
    c.notes = [note, ...c.notes.filter((n) => n.id !== id)].sort((a, b) => b.date.localeCompare(a.date));
  });
  return { message: "Note saved. It is live on the site." };
}

export async function saveContact(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const contact = {
    email: text(form, "email"),
    youtube: text(form, "youtube"),
    linkedin: text(form, "linkedin"),
    x: text(form, "x"),
    github: text(form, "github"),
  };
  const links = [contact.youtube, contact.linkedin, contact.x, contact.github];
  if (links.some((l) => l && !l.startsWith("https://"))) return { error: "Profile links must start with https://" };
  if (contact.email && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(contact.email)) return { error: "Check the email address." };
  await update((c) => (c.contact = contact));
  return { message: "Contact details saved." };
}

export async function remove(form: FormData) {
  await requireAdmin();
  const id = text(form, "id");
  const type = text(form, "type");
  if (type === "enquiry") {
    await saveEnquiries((await getEnquiries()).filter((e) => e.id !== id));
    revalidatePath("/admin");
    return;
  }
  await update((c) => {
    if (type === "video") c.videos = c.videos.filter((v) => v.id !== id);
    if (type === "note") c.notes = c.notes.filter((n) => n.id !== id);
  });
}
