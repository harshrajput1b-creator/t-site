import { randomUUID } from "crypto";
import { isAdmin } from "@/lib/auth";
import { saveFile } from "@/lib/store";

const MAX = 3 * 1024 * 1024;

/** The type is read from the file's own bytes, never from its name. */
function detect(b: Buffer) {
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  return null;
}

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!(await isAdmin())) return fail("Sign in again.", 401);
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return fail("Request refused.", 403);
  if (Number(request.headers.get("content-length")) > MAX + 100_000) return fail("Files must be 3 MB or smaller.", 413);
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || file.size > MAX) return fail("Files must be 3 MB or smaller.", 413);
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = detect(bytes);
  if (!type) return fail("Only PNG, JPG, WEBP and PDF files are accepted.", 415);
  const id = randomUUID();
  try {
    await saveFile(id, { type, data: bytes.toString("base64") });
  } catch {
    return fail("The file could not be stored.", 500);
  }
  return Response.json({ url: `/atlas-files/${id}` });
}
