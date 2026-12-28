"use client";

import { useEffect, useState, useTransition } from "react";
import { status, type Asset, type AtlasNode } from "@/lib/atlas/types";
import { changeState, deleteNode, moveNode, saveNode, type Input, type Result } from "./actions";

const toInput = (node: AtlasNode | undefined, parentId: string | null): Input =>
  node
    ? { ...node.draft, videos: node.draft.videos.map((v) => `https://youtu.be/${v}`).join("\n") }
    : { title: "", parentId, description: "", body: "", videos: "", images: [], pdfs: [], related: [] };

function Assets({ label, accept, list, onChange, onError }: {
  label: string;
  accept: string;
  list: Asset[];
  onChange: (update: (list: Asset[]) => Asset[]) => void;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return onError("Files must be 3 MB or smaller. For larger files, add a link instead.");
    setBusy(true);
    const form = new FormData();
    form.set("file", file);
    try {
      const res = await fetch("/admin/atlas/upload", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onChange((l) => [...l, { url: json.url, title: file.name.replace(/\.\w+$/, "") }]);
      onError("");
    } catch (e) {
      onError(e instanceof Error && e.message ? e.message : "Upload failed.");
    }
    setBusy(false);
  };
  const edit = (i: number, patch: Partial<Asset>) => onChange((l) => l.map((a, n) => (n === i ? { ...a, ...patch } : a)));
  return (
    <fieldset className="space-y-3 border-t border-line pt-5">
      <legend className="pr-3 font-serif text-xl">{label}</legend>
      {list.map((a, i) => (
        <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="field">Title<input value={a.title} onChange={(e) => edit(i, { title: e.target.value })} /></label>
          <label className="field">Link<input value={a.url} placeholder="https://" onChange={(e) => edit(i, { url: e.target.value })} /></label>
          <button type="button" className="nav-link cursor-pointer" onClick={() => onChange((l) => l.filter((_, n) => n !== i))}>Remove</button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-4">
        <label className="button">
          {busy ? "Uploading" : "Upload file"}
          <input type="file" accept={accept} className="sr-only" disabled={busy} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <button type="button" className="nav-link cursor-pointer" onClick={() => onChange((l) => [...l, { url: "", title: "" }])}>Add a link</button>
      </div>
    </fieldset>
  );
}

export function Studio({ nodes }: { nodes: AtlasNode[] }) {
  const [id, setId] = useState<string | null>(null);
  const [form, setForm] = useState<Input>(toInput(undefined, null));
  const [dirty, setDirty] = useState(false);
  const [note, setNote] = useState<Result>({});
  const [pending, start] = useTransition();
  const node = nodes.find((n) => n.id === id);
  const sorted = [...nodes].sort((a, b) => a.order - b.order);
  const kids = (parent: string | null) => sorted.filter((n) => n.draft.parentId === parent);
  const label = (n: AtlasNode): string => {
    const parent = nodes.find((p) => p.id === n.draft.parentId);
    return parent && parent.draft.parentId !== n.id ? `${label(parent)} / ${n.draft.title}` : n.draft.title;
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const open = (next: string | null, parentId: string | null = null) => {
    if (dirty && !window.confirm("Discard unsaved changes?")) return;
    setId(next);
    setForm(toInput(nodes.find((n) => n.id === next), parentId));
    setDirty(false);
    setNote({});
    document.getElementById("editor")?.scrollIntoView({ block: "nearest" });
  };
  const set = <K extends keyof Input>(key: K, value: Input[K] | ((v: Input[K]) => Input[K])) => {
    setForm((f) => ({ ...f, [key]: typeof value === "function" ? (value as (v: Input[K]) => Input[K])(f[key]) : value }));
    setDirty(true);
  };
  const run = (task: () => Promise<Result>, after?: (r: Result) => void) =>
    start(async () => {
      try {
        const result = await task();
        setNote(result);
        if (!result.error) after?.(result);
      } catch {
        setNote({ error: "That did not save. Check your connection, or sign in again in another tab." });
      }
    });
  const save = (publish: boolean) => run(() => saveNode(id, form, publish), (r) => { setId(r.id!); setDirty(false); });

  const tree = (parent: string | null) => (
    <ul className={parent ? "ml-3 border-l border-line pl-3" : ""}>
      {kids(parent).map((n) => (
        <li key={n.id}>
          <div className={`flex items-center gap-2 py-1.5 ${n.id === id ? "text-accent" : ""}`}>
            <button type="button" onClick={() => open(n.id)} className="min-w-0 flex-1 cursor-pointer text-left">
              <span className={parent ? "" : "font-serif text-xl"}>{n.draft.title}</span>
              {status(n) !== "Published" && <span className="block text-xs text-muted">{status(n)}</span>}
            </button>
            {([[-1, "↑", "up"], [1, "↓", "down"]] as const).map(([step, icon, word]) => (
              <button key={word} type="button" disabled={pending} aria-label={`Move ${n.draft.title} ${word}`} className="cursor-pointer px-2 text-muted hover:text-ink" onClick={() => run(() => moveNode(n.id, step))}>{icon}</button>
            ))}
            <button type="button" aria-label={`Add a topic inside ${n.draft.title}`} className="cursor-pointer px-2 text-muted hover:text-ink" onClick={() => open(null, n.id)}>+</button>
          </div>
          {tree(n.id)}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="mt-12 grid gap-14 lg:grid-cols-12">
      <aside className="lg:col-span-4">
        <button type="button" className="button mb-6" onClick={() => open(null)}>New main category</button>
        <div className="max-h-[70vh] overflow-y-auto border-t border-line pt-3">{tree(null)}</div>
      </aside>

      <form id="editor" className="space-y-7 lg:col-span-8" onSubmit={(e) => { e.preventDefault(); save(false); }}>
        <h2 className="font-serif text-3xl">{node ? node.draft.title : "New topic"} {node && <span className="font-sans text-sm text-muted">{status(node)}</span>}</h2>
        <label className="field">Title<input value={form.title} maxLength={80} required onChange={(e) => set("title", e.target.value)} /></label>
        <label className="field">Sits inside
          <select value={form.parentId ?? ""} onChange={(e) => set("parentId", e.target.value || null)}>
            <option value="">Nothing (a main category)</option>
            {nodes.filter((n) => n.id !== id).map((n) => <option key={n.id} value={n.id}>{label(n)}</option>)}
          </select>
        </label>
        <label className="field">Short description<textarea rows={2} maxLength={300} value={form.description} onChange={(e) => set("description", e.target.value)} /></label>
        <label className="field">Written lesson (leave a blank line between paragraphs; start a line with ## for a subheading)
          <textarea rows={10} value={form.body} maxLength={30000} onChange={(e) => set("body", e.target.value)} />
        </label>
        <label className="field">YouTube links, one per line<textarea rows={3} value={form.videos} onChange={(e) => set("videos", e.target.value)} /></label>
        <Assets label="Images" accept="image/png,image/jpeg,image/webp" list={form.images} onChange={(u) => set("images", u)} onError={(error) => setNote({ error })} />
        <Assets label="PDF material" accept="application/pdf" list={form.pdfs} onChange={(u) => set("pdfs", u)} onError={(error) => setNote({ error })} />
        <details className="border-t border-line pt-5">
          <summary className="cursor-pointer font-serif text-xl">Connected topics ({form.related.length})</summary>
          <div className="mt-4 grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
            {nodes.filter((n) => n.id !== id).map((n) => (
              <label key={n.id} className="flex gap-2 text-sm">
                <input type="checkbox" checked={form.related.includes(n.id)} onChange={(e) => set("related", (r) => (e.target.checked ? [...r, n.id] : r.filter((x) => x !== n.id)))} />
                {label(n)}
              </label>
            ))}
          </div>
        </details>

        <div className="sticky bottom-0 border-t border-line bg-bg py-4">
          <div className="flex flex-wrap items-center gap-3">
            <button className="button" disabled={pending}>Save draft</button>
            <button type="button" className="button button-solid" disabled={pending} onClick={() => save(true)}>Publish</button>
            {node && !dirty && <a className="button" target="_blank" href={`/admin/atlas/preview?topic=${node.id}`}>Preview</a>}
            {node?.live && <button type="button" className="nav-link cursor-pointer" onClick={() => run(() => changeState(node.id, "unpublish"))}>Unpublish</button>}
            {node && <button type="button" className="nav-link cursor-pointer" onClick={() => run(() => changeState(node.id, node.archived ? "restore" : "archive"))}>{node.archived ? "Restore" : "Archive"}</button>}
            {node && (
              <button type="button" className="nav-link cursor-pointer" onClick={() => window.confirm(`Permanently delete "${node.draft.title}"?`) && run(() => deleteNode(node.id), () => { setId(null); setForm(toInput(undefined, null)); setDirty(false); })}>
                Delete
              </button>
            )}
          </div>
          <p role="status" className={`mt-3 text-sm ${note.error ? "text-accent" : "text-muted"}`}>
            {pending ? "Saving" : note.error || note.message || (dirty ? "Unsaved changes. Save the draft to preview it." : "")}
          </p>
        </div>
      </form>
    </div>
  );
}
