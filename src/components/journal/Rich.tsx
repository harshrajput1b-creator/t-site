import type { ReactNode } from "react";

// A small, safe formatter. It only ever creates text elements, never raw HTML.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/);
    if (link) return <a key={i} href={link[2]} target="_blank" rel="noreferrer">{link[1]}</a>;
    return part;
  });
}

const KINDS = [
  ["h3", /^## /], ["h4", /^### /], ["ul", /^[-•] /], ["ol", /^\d+[.)] /], ["blockquote", /^> /], ["p", /^/],
] as const;

export function Rich({ text }: { text: string }) {
  const blocks: { kind: (typeof KINDS)[number][0]; lines: string[] }[] = [];
  let gap = true;
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    if (!line) { gap = true; continue; }
    const [kind, mark] = KINDS.find(([, m]) => m.test(line))!;
    const content = line.replace(mark, "");
    const last = blocks.at(-1);
    if (!gap && last?.kind === kind && kind !== "h3" && kind !== "h4") last.lines.push(content);
    else blocks.push({ kind, lines: [content] });
    gap = false;
  }
  return (
    <div className="journal-rich">
      {blocks.map(({ kind, lines }, i) => {
        const Tag = kind;
        if (kind === "ul" || kind === "ol") return <Tag key={i}>{lines.map((l, n) => <li key={n}>{inline(l)}</li>)}</Tag>;
        return <Tag key={i}>{lines.map((l, n) => <span key={n}>{n > 0 && <br />}{inline(l)}</span>)}</Tag>;
      })}
    </div>
  );
}
