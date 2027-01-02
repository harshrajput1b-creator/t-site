"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Article } from "@/components/journal/Article";
import { longDate, monthName, shiftMonth, shortDate, weeks } from "@/lib/journal/dates";
import { state, type Entry, type JournalData, type Picture } from "@/lib/journal/types";
import { deleteEntry, saveEntry, unpublishEntry, type Result } from "./actions";

const blank = (date: string): JournalData => ({
  date, title: "", market: "", session: "", overview: "", observations: "", analysis: "", takeaways: "", images: [], related: [],
});

/** Large screenshots are resized in the browser so charts upload easily. */
async function prepare(file: File): Promise<File> {
  if (file.size <= 900_000) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9));
  return blob && blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file;
}

async function upload(file: File): Promise<string> {
  const form = new FormData();
  form.set("file", await prepare(file));
  const res = await fetch("/admin/atlas/upload", { method: "POST", body: form });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error);
  return json.url;
}

/** A text box with formatting buttons, so no syntax has to be memorised. */
function Editor({ label, value, rows, onChange }: { label: string; value: string; rows: number; onChange: (v: string) => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  const format = (before: string, after = "", line = false) => {
    const el = box.current!;
    let { selectionStart: a, selectionEnd: b } = el;
    if (line) a = value.lastIndexOf("\n", a - 1) + 1;
    const chosen = value.slice(a, b);
    const next = line ? chosen.split("\n").map((l) => before + l).join("\n") : before + (chosen || "text") + after;
    onChange(value.slice(0, a) + next + value.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + next.length - after.length); });
  };
  const tools: [string, () => void][] = [
    ["Heading", () => format("## ", "", true)], ["Subheading", () => format("### ", "", true)],
    ["Bold", () => format("**", "**")], ["Italic", () => format("*", "*")],
    ["Bullet list", () => format("- ", "", true)], ["Numbered list", () => format("1. ", "", true)], ["Quote", () => format("> ", "", true)],
  ];
  return (
    <div>
      <label className="field">{label}
        <textarea ref={box} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
      <div role="toolbar" aria-label={`Format ${label}`} className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        {tools.map(([name, act]) => (
          <button key={name} type="button" className="cursor-pointer text-xs text-muted hover:text-ink" onClick={act}>{name}</button>
        ))}
      </div>
    </div>
  );
}

export function Studio({ entries, today }: { entries: Entry[]; today: string }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [id, setId] = useState<string | null>(null);
  const [form, setForm] = useState<JournalData | null>(null);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [note, setNote] = useState<Result>({});
  const [pending, start] = useTransition();
  const entry = entries.find((e) => e.id === id);
  const sorted = [...entries].sort((a, b) => b.draft.date.localeCompare(a.draft.date));
  const busy = pending || uploading > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const leave = () => !dirty || window.confirm("Discard unsaved changes?");
  const openDate = (date: string) => {
    if (uploading || !leave()) return;
    const found = entries.find((e) => e.draft.date === date);
    setId(found?.id ?? null);
    setForm(found ? { ...found.draft } : blank(date));
    setMonth(date.slice(0, 7));
    setDirty(false); setPreview(false); setNote({});
  };
  const change = (update: (f: JournalData) => JournalData) => { setForm((f) => f && update(f)); setDirty(true); };
  const set = <K extends keyof JournalData>(key: K, value: JournalData[K]) => change((f) => ({ ...f, [key]: value }));
  const picture = (i: number, patch: Partial<Picture>) => change((f) => ({ ...f, images: f.images.map((p, n) => (n === i ? { ...p, ...patch } : p)) }));
  const swap = (i: number, j: number) => change((f) => {
    const images = [...f.images];
    [images[i], images[j]] = [images[j], images[i]];
    return { ...f, images };
  });

  const addFiles = async (files: File[], replace?: number) => {
    setUploading((n) => n + 1);
    setNote({});
    for (const file of files) {
      try {
        const url = await upload(file);
        if (replace === undefined) change((f) => ({ ...f, images: [...f.images, { url, caption: "", note: "" }] }));
        else picture(replace, { url });
      } catch (e) {
        setNote({ error: `${file.name}: ${e instanceof Error && e.message ? e.message : "upload failed."}` });
      }
    }
    setUploading((n) => n - 1);
  };

  const run = (task: () => Promise<Result>, after?: (r: Result) => void) =>
    start(async () => {
      try {
        const result = await task();
        setNote(result);
        if (!result.error) after?.(result);
      } catch {
        setNote({ error: "That did not save. Sign in again in another tab, then retry." });
      }
    });
  const save = (publish: boolean) => run(() => saveEntry(id, form!, publish), (r) => { setId(r.id!); setDirty(false); });

  return (
    <div className="mt-12 grid gap-14 lg:grid-cols-12">
      <aside className="lg:col-span-4">
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Previous month" className="cursor-pointer px-3 py-1" onClick={() => setMonth(shiftMonth(month, -1))}>←</button>
          <p className="font-serif text-2xl">{monthName(month)} {month.slice(0, 4)}</p>
          <button type="button" aria-label="Next month" className="cursor-pointer px-3 py-1" onClick={() => setMonth(shiftMonth(month, 1))}>→</button>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-px text-center">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} aria-hidden className="text-xs text-muted">{d}</span>)}
          {weeks(month).map((date) => {
            const found = entries.find((e) => e.draft.date === date);
            const status = found ? state(found) : "";
            return (
              <button key={date} type="button" onClick={() => openDate(date)} aria-label={`${longDate(date)}${status ? `, ${status}` : ", new entry"}`}
                className={`flex h-11 cursor-pointer flex-col items-center justify-center border text-sm ${form?.date === date ? "border-ink" : "border-transparent hover:border-line"} ${date.startsWith(month) ? "" : "opacity-30"}`}>
                {Number(date.slice(8))}
                <span className={`mt-1 h-1.5 w-1.5 rounded-full ${!found ? "" : status === "Draft" ? "border border-muted" : status === "Published" ? "bg-[#c2a15f]" : "border-2 border-[#c2a15f]"}`} />
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">Filled gold: published. Gold ring: published, with unpublished changes. Grey ring: draft. Select any date to write.</p>
        <ul className="mt-8 max-h-96 overflow-y-auto border-t border-line">
          {sorted.map((e) => (
            <li key={e.id} className="border-b border-line">
              <button type="button" onClick={() => openDate(e.draft.date)} className={`w-full cursor-pointer py-3 text-left ${e.id === id ? "text-accent" : ""}`}>
                <span className="block font-serif text-lg">{e.draft.title}</span>
                <span className="text-xs text-muted">{shortDate(e.draft.date)} {e.draft.date.slice(0, 4)}, {state(e)}</span>
              </button>
            </li>
          ))}
          {!sorted.length && <li className="py-4 text-sm text-muted">No entries yet. Select a date to write the first.</li>}
        </ul>
      </aside>

      <div className="min-w-0 lg:col-span-8">
        {!form ? (
          <div className="border-t border-line pt-8">
            <p className="font-serif text-3xl">Select a date to begin.</p>
            <button type="button" className="button button-solid mt-8" onClick={() => openDate(today)}>Write today&rsquo;s entry</button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); save(false); }}>
            {preview ? (
              <div className="pb-10"><Article entry={form} /></div>
            ) : (
              <div className="space-y-8 pb-10">
                <label className="field">Title<input required maxLength={140} value={form.title} onChange={(e) => set("title", e.target.value)} /></label>
                <div className="grid gap-6 sm:grid-cols-3">
                  <label className="field">Publication date<input type="date" required value={form.date} onChange={(e) => set("date", e.target.value)} /></label>
                  <label className="field">Market<input maxLength={80} placeholder="For example, Nifty 50" value={form.market} onChange={(e) => set("market", e.target.value)} /></label>
                  <label className="field">Session<input maxLength={80} placeholder="For example, Morning session" value={form.session} onChange={(e) => set("session", e.target.value)} /></label>
                </div>
                <label className="field">Market overview<textarea rows={4} maxLength={1500} value={form.overview} onChange={(e) => set("overview", e.target.value)} /></label>
                <Editor label="Detailed observations" rows={8} value={form.observations} onChange={(v) => set("observations", v)} />
                <Editor label="Analysis" rows={12} value={form.analysis} onChange={(v) => set("analysis", v)} />

                <fieldset className="space-y-6 border-t border-line pt-5">
                  <legend className="pr-3 font-serif text-xl">Images and charts</legend>
                  {form.images.map((img, i) => (
                    <div key={img.url} className="grid gap-4 border-b border-line pb-6 sm:grid-cols-[10rem_1fr]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt="" className="w-full border border-line" />
                      <div>
                        <label className="field">Caption<input maxLength={200} value={img.caption} onChange={(e) => picture(i, { caption: e.target.value })} /></label>
                        <label className="field mt-3">Annotation<textarea rows={2} maxLength={1000} value={img.note} onChange={(e) => picture(i, { note: e.target.value })} /></label>
                        <div className="mt-3 flex flex-wrap gap-5 text-sm">
                          <label className="cursor-pointer underline">Replace
                            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(e) => { addFiles([...e.target.files!], i); e.target.value = ""; }} />
                          </label>
                          <button type="button" className="cursor-pointer" onClick={() => set("images", form.images.filter((_, n) => n !== i))}>Remove</button>
                          {i > 0 && <button type="button" className="cursor-pointer" onClick={() => swap(i, i - 1)}>Move up</button>}
                          {i < form.images.length - 1 && <button type="button" className="cursor-pointer" onClick={() => swap(i, i + 1)}>Move down</button>}
                        </div>
                      </div>
                    </div>
                  ))}
                  <label className="button">
                    {uploading ? "Uploading" : "Upload images"}
                    <input type="file" multiple accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(e) => { addFiles([...e.target.files!]); e.target.value = ""; }} />
                  </label>
                </fieldset>

                <label className="field">Key takeaways and lessons, one per line<textarea rows={4} maxLength={4000} value={form.takeaways} onChange={(e) => set("takeaways", e.target.value)} /></label>
                {entries.some((e) => e.id !== id) && (
                  <details className="border-t border-line pt-5">
                    <summary className="cursor-pointer font-serif text-xl">Related entries ({form.related.length})</summary>
                    <div className="mt-4 max-h-56 space-y-2 overflow-y-auto">
                      {sorted.filter((e) => e.id !== id).map((e) => (
                        <label key={e.id} className="flex gap-2 text-sm">
                          <input type="checkbox" checked={form.related.includes(e.id)} onChange={(ev) => set("related", ev.target.checked ? [...form.related, e.id] : form.related.filter((r) => r !== e.id))} />
                          {shortDate(e.draft.date)}: {e.draft.title}
                        </label>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}

            <div className="sticky bottom-0 z-10 border-t border-line bg-bg py-4">
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="button" onClick={() => setPreview(!preview)}>{preview ? "Back to editing" : "Preview"}</button>
                <button type="button" className="button" disabled={busy} onClick={() => save(false)}>Save draft</button>
                <button type="button" className="button button-solid" disabled={busy} onClick={() => save(true)}>Publish</button>
                {entry?.live && <button type="button" className="nav-link cursor-pointer" disabled={busy} onClick={() => run(() => unpublishEntry(entry.id))}>Unpublish</button>}
                {entry?.live && <a className="nav-link" target="_blank" href={`/journal/${entry.live.date}`}>View live</a>}
                {entry && (
                  <button type="button" className="nav-link cursor-pointer" disabled={busy}
                    onClick={() => window.confirm(`Permanently delete "${entry.draft.title}"?`) && run(() => deleteEntry(entry.id), () => { setId(null); setForm(null); setDirty(false); })}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
        <p role="status" className={`mt-3 text-sm ${note.error ? "text-accent" : "text-muted"}`}>
          {pending ? "Saving" : note.error || note.message || (dirty ? "Unsaved changes." : "")}
        </p>
      </div>
    </div>
  );
}
