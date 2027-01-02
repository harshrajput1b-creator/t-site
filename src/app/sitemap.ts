import type { MetadataRoute } from "next";

import { getJournal } from "@/lib/store";
import { published } from "@/lib/journal/types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const entries = published(await getJournal()).map((e) => ({ url: `${base}/journal/${e.date}` }));
  return [{ url: base }, { url: `${base}/atlas` }, ...entries];
}
