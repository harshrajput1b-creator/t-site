"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getJournal, saveJournal } from "@/lib/store";
import { isDate, shortDate } from "@/lib/journal/dates";
import type { Entry, JournalData } from "@/lib/journal/types";

export type Result = { id?: string; error?: string; message?: string };
const clip = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const safeUrl = (u: string) => /^https:\/\/\S+$/.test(u) || /^\/atlas-files\/[a-f0-9-]{36}$/.test(u);

async function commit(entries: Entry[]) {
  await saveJournal(entries);
  revalidatePath("/");
  revalidatePath("/admin/journal");
}

export async function saveEntry(id: string | null, input: JournalData, publish: boolean): Promise<Result> {
  await requireAdmin();
  const entries = await getJournal();
  const existing = entries.find((e) => e.id === id);
  if (id && !existing) return { error: "This entry no longer exists. Reload the page." };

  const data: JournalData = {
    date: clip(input.date, 10),
    title: clip(input.title, 140),
    market: clip(input.market, 80),
    session: clip(input.session, 80),
    overview: clip(input.overview, 1500),
    observations: clip(input.observations, 30000),
    analysis: clip(input.analysis, 50000),
    takeaways: clip(input.takeaways, 4000),
    images: (Array.isArray(input.images) ? input.images : []).slice(0, 30)
      .map((i) => ({ url: clip(i?.url, 600), caption: clip(i?.caption, 200), note: clip(i?.note, 1000) }))
      .filter((i) => i.url),
    related: (Array.isArray(input.related) ? input.related : []).filter((r) => r !== id && entries.some((e) => e.id === r)),
  };
  if (!isDate(data.date)) return { error: "Choose a date." };
  if (!data.title) return { error: "Give the entry a title." };
  if (data.images.some((i) => !safeUrl(i.url))) return { error: "Image links must start with https://" };
  // One entry per date, whether it is a draft or already public.
  if (entries.some((e) => e.id !== id && (e.draft.date === data.date || e.live?.date === data.date)))
    return { error: `There is already an entry for ${shortDate(data.date)}. Edit that one instead.` };

  const at = new Date().toISOString();
  const entry: Entry = existing ?? { id: randomUUID(), draft: data, live: null, createdAt: at, updatedAt: at };
  entry.draft = data;
  entry.updatedAt = at;
  if (publish) entry.live = data;
  if (!existing) entries.push(entry);
  await commit(entries);
  return { id: entry.id, message: publish ? "Published. It is live on the website." : "Draft saved. Visitors cannot see this version." };
}

export async function unpublishEntry(id: string): Promise<Result> {
  await requireAdmin();
  const entries = await getJournal();
  const entry = entries.find((e) => e.id === id);
  if (!entry) return { error: "Entry not found." };
  entry.live = null;
  entry.updatedAt = new Date().toISOString();
  await commit(entries);
  return { message: "Unpublished. The draft is kept." };
}

export async function deleteEntry(id: string): Promise<Result> {
  await requireAdmin();
  await commit((await getJournal()).filter((e) => e.id !== id));
  return { message: "Entry deleted." };
}
