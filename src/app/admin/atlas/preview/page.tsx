import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getAtlas } from "@/lib/store";
import { visibleNodes } from "@/lib/atlas/types";
import { Atlas } from "@/components/atlas/Atlas";
import "@/app/atlas/atlas.css";

export const metadata: Metadata = { title: "Atlas preview", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Preview() {
  await requireAdmin();
  return (
    <main>
      <div className="fixed inset-x-0 top-0 flex h-18 items-center justify-between gap-4 border-b border-line px-6">
        <p className="text-sm">Preview with drafts. Only you can see this.</p>
        <a href="/admin/atlas" className="button">Back to studio</a>
      </div>
      <Atlas nodes={visibleNodes(await getAtlas(), true)} />
    </main>
  );
}
