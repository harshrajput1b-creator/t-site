import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { Content, Enquiry } from "./types";
import type { AtlasNode } from "./atlas/types";
import type { Entry } from "./journal/types";
import { seed } from "./atlas/seed";

const EMPTY: Content = {
  videos: [],
  notes: [],
  contact: { email: "", youtube: "", linkedin: "", x: "", github: "" },
};

const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;

async function redis(command: string[]) {
  const res = await fetch(url!, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Storage request failed (${res.status})`);
  return (await res.json()).result;
}

const file = (key: string) => path.join(process.cwd(), "data", `${key}.json`);

async function read<T>(key: string, fallback: T): Promise<T> {
  if (url && token) {
    const raw = await redis(["GET", `t:${key}`]);
    return raw ? (JSON.parse(raw) as T) : fallback;
  }
  try {
    return JSON.parse(await fs.readFile(file(key), "utf8")) as T;
  } catch (error) {
    // Only a missing file means "empty". Anything else must not be overwritten.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

async function write<T>(key: string, value: T) {
  const json = JSON.stringify(value, null, 2);
  if (url && token) {
    await redis(["SET", `t:${key}`, json]);
    return;
  }
  await fs.mkdir(path.dirname(file(key)), { recursive: true });
  await fs.writeFile(`${file(key)}.tmp`, json);
  await fs.rename(`${file(key)}.tmp`, file(key));
}

export const getContent = async () => ({ ...EMPTY, ...(await read<Partial<Content>>("content", {})) }) as Content;
export const saveContent = (content: Content) => write("content", content);
export const getEnquiries = () => read<Enquiry[]>("enquiries", []);
export const saveEnquiries = (list: Enquiry[]) => write("enquiries", list);

// Market Atlas
export const getAtlas = async () => (await read<AtlasNode[] | null>("atlas", null)) ?? seed();
export const saveAtlas = (nodes: AtlasNode[]) => write("atlas", nodes);
export type StoredFile = { type: string; data: string };
export const getFile = (id: string) => read<StoredFile | null>(`file-${id}`, null);
export const saveFile = (id: string, value: StoredFile) => write(`file-${id}`, value);

// Market Journal
export const getJournal = () => read<Entry[]>("journal", []);
export const saveJournal = (entries: Entry[]) => write("journal", entries);
