import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getAtlas } from "@/lib/store";
import { Studio } from "./Studio";

export const metadata: Metadata = { title: "Atlas Studio", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Page() {
  await requireAdmin();
  return (
    <main className="shell py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-4xl">Atlas Studio</h1>
        <div className="flex gap-3">
          <a href="/admin" className="button">Content admin</a>
          <a href="/atlas" className="button">View Atlas</a>
        </div>
      </div>
      <Studio nodes={await getAtlas()} />
    </main>
  );
}
