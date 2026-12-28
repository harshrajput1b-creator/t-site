import { isAdmin } from "@/lib/auth";
import { getAtlas, getFile } from "@/lib/store";
import { visibleNodes } from "@/lib/atlas/types";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = new Response("Not found", { status: 404 });
  if (!/^[a-f0-9-]{36}$/.test(id)) return missing;
  const url = `/atlas-files/${id}`;
  // Public only while a published topic uses the file; drafts stay private.
  const published = visibleNodes(await getAtlas()).some((n) => [...n.images, ...n.pdfs].some((a) => a.url === url));
  if (!published && !(await isAdmin())) return missing;
  const file = await getFile(id);
  if (!file) return missing;
  return new Response(new Uint8Array(Buffer.from(file.data, "base64")), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": "inline",
      "Cache-Control": published ? "public, max-age=300" : "private, no-store",
    },
  });
}
