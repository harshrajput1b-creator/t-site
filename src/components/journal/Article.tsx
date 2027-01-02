import { longDate } from "@/lib/journal/dates";
import type { JournalData } from "@/lib/journal/types";
import { Rich } from "./Rich";
import "./journal.css";

/** The reading layout, shared by the public page and the studio preview. */
export function Article({ entry }: { entry: JournalData }) {
  const takeaways = entry.takeaways.split("\n").map((l) => l.replace(/^[-•]\s*/, "").trim()).filter(Boolean);
  const facts = [["Market", entry.market], ["Session", entry.session]].filter(([, v]) => v);
  const section = (title: string, children: React.ReactNode) => (
    <section className="grid gap-6 border-t border-line py-14 lg:grid-cols-12">
      <h2 className="font-serif text-2xl text-accent italic lg:col-span-3">{title}</h2>
      <div className="max-w-[68ch] lg:col-span-8 lg:col-start-5">{children}</div>
    </section>
  );
  return (
    <article>
      <header className="pb-14">
        <p className="text-muted">{entry.date && longDate(entry.date)}</p>
        <h1 className="display mt-6 max-w-[20ch] text-[clamp(2.75rem,6vw,5.25rem)]">{entry.title || "Untitled entry"}</h1>
        {facts.length > 0 && (
          <dl className="mt-10 flex flex-wrap gap-x-14 gap-y-4">
            {facts.map(([k, v]) => (
              <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="mt-1 font-serif text-xl">{v}</dd></div>
            ))}
          </dl>
        )}
      </header>
      {entry.overview && section("Market overview", <p className="font-serif text-2xl leading-relaxed font-light whitespace-pre-line">{entry.overview}</p>)}
      {entry.observations && section("Observations", <Rich text={entry.observations} />)}
      {entry.analysis && section("Analysis", <Rich text={entry.analysis} />)}
      {entry.images.length > 0 && (
        <section className="space-y-16 border-t border-line py-14">
          {entry.images.map((img, i) => (
            <figure key={`${img.url}-${i}`} className="grid gap-5 lg:grid-cols-12">
              <a href={img.url} target="_blank" rel="noreferrer" title="Open full size" className="border border-line lg:col-span-9 lg:col-start-4 lg:row-start-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.caption || `Chart ${i + 1}`} loading="lazy" className="w-full" />
              </a>
              <figcaption className="lg:col-span-3 lg:row-start-1">
                {img.caption && <span className="block font-serif text-xl leading-snug">{img.caption}</span>}
                {img.note && <span className="mt-3 block text-sm leading-relaxed whitespace-pre-line text-muted">{img.note}</span>}
              </figcaption>
            </figure>
          ))}
        </section>
      )}
      {takeaways.length > 0 && section("Key takeaways", (
        <ol>
          {takeaways.map((t, i) => (
            <li key={i} className="flex gap-6 border-b border-line py-5 first:pt-0 last:border-0">
              <span className="font-serif text-xl text-[#c2a15f]">{i + 1}</span>
              <span className="font-serif text-xl leading-relaxed">{t}</span>
            </li>
          ))}
        </ol>
      ))}
    </article>
  );
}
