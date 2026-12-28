"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getAtlas, saveAtlas } from "@/lib/store";
import { youtubeId } from "@/lib/format";
import type { Asset, AtlasNode, NodeData } from "@/lib/atlas/types";

export type Input = Omit<NodeData, "videos"> & { videos: string };
export type Result = { id?: string; error?: string; message?: string };

const clip = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
// Only https links or files uploaded here. This blocks "javascript:" and similar.
const safeUrl = (u: string) => /^https:\/\/\S+$/.test(u) || /^\/atlas-files\/[a-f0-9-]{36}$/.test(u);
const assets = (list: unknown): Asset[] =>
  (Array.isArray(list) ? list : []).slice(0, 20).map((a) => ({ url: clip(a?.url, 600), title: clip(a?.title, 160) })).filter((a) => a.url);

async function commit(nodes: AtlasNode[]) {
  await saveAtlas(nodes);
  revalidatePath("/atlas");
  revalidatePath("/admin/atlas");
}

export async function saveNode(id: string | null, input: Input, publish: boolean): Promise<Result> {
  await requireAdmin();
  const nodes = await getAtlas();
  const existing = nodes.find((n) => n.id === id);
  if (id && !existing) return { error: "This topic no longer exists. Reload the page." };

  const lines = String(input.videos ?? "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 20);
  const videos = lines.map(youtubeId);
  if (videos.includes(null)) return { error: `Not a YouTube link: ${lines[videos.indexOf(null)]}` };

  const data: NodeData = {
    title: clip(input.title, 80),
    parentId: input.parentId || null,
    description: clip(input.description, 300),
    body: clip(input.body, 30000),
    videos: [...new Set(videos as string[])],
    images: assets(input.images),
    pdfs: assets(input.pdfs),
    related: (Array.isArray(input.related) ? input.related : []).filter((r) => r !== id && nodes.some((n) => n.id === r)),
  };
  if (!data.title) return { error: "Give the topic a title." };
  if ([...data.images, ...data.pdfs].some((a) => !safeUrl(a.url))) return { error: "Image and PDF links must start with https://" };

  // A topic may not sit inside itself.
  const seen = new Set([id]);
  for (let p = data.parentId; p; ) {
    const parent = nodes.find((n) => n.id === p);
    if (!parent) return { error: "That parent no longer exists." };
    if (seen.has(p)) return { error: "A topic cannot be placed inside itself." };
    seen.add(p);
    p = parent.draft.parentId;
  }

  const at = new Date().toISOString();
  const node: AtlasNode = existing ?? {
    id: randomUUID(),
    order: Math.max(-1, ...nodes.filter((n) => n.draft.parentId === data.parentId).map((n) => n.order)) + 1,
    archived: false,
    draft: data,
    live: null,
    createdAt: at,
    updatedAt: at,
  };
  node.draft = data;
  node.updatedAt = at;
  if (publish) node.live = data;
  if (!existing) nodes.push(node);
  await commit(nodes);

  if (!publish) return { id: node.id, message: "Draft saved. Visitors cannot see it yet." };
  const hidden = data.parentId && !nodes.some((n) => n.id === data.parentId && n.live && !n.archived);
  return {
    id: node.id,
    message: node.archived ? "Saved, but archived topics stay hidden." : hidden ? "Published. It will appear once its parent is published." : "Published to the Atlas.",
  };
}

export async function changeState(id: string, change: "unpublish" | "archive" | "restore"): Promise<Result> {
  await requireAdmin();
  const nodes = await getAtlas();
  const node = nodes.find((n) => n.id === id);
  if (!node) return { error: "Topic not found." };
  if (change === "unpublish") node.live = null;
  else node.archived = change === "archive";
  node.updatedAt = new Date().toISOString();
  await commit(nodes);
  return { message: change === "restore" ? "Restored." : "Hidden from visitors, including anything inside it." };
}

export async function deleteNode(id: string): Promise<Result> {
  await requireAdmin();
  const nodes = await getAtlas();
  if (nodes.some((n) => n.draft.parentId === id || n.live?.parentId === id))
    return { error: "Move or delete the topics inside it first, or archive it instead." };
  const rest = nodes.filter((n) => n.id !== id);
  for (const n of rest) {
    n.draft = { ...n.draft, related: n.draft.related.filter((r) => r !== id) };
    if (n.live) n.live = { ...n.live, related: n.live.related.filter((r) => r !== id) };
  }
  await commit(rest);
  return { message: "Deleted." };
}

/** Order changes apply to the public map immediately. */
export async function moveNode(id: string, step: -1 | 1): Promise<Result> {
  await requireAdmin();
  const nodes = await getAtlas();
  const node = nodes.find((n) => n.id === id);
  if (!node) return { error: "Topic not found." };
  const siblings = nodes.filter((n) => n.draft.parentId === node.draft.parentId).sort((a, b) => a.order - b.order);
  const from = siblings.indexOf(node);
  const to = from + step;
  if (to < 0 || to >= siblings.length) return {};
  [siblings[from], siblings[to]] = [siblings[to], siblings[from]];
  siblings.forEach((n, i) => (n.order = i));
  await commit(nodes);
  return {};
}
