import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Article } from "@/components/journal/Article";
import { getJournal } from "@/lib/store";
import { published } from "@/lib/journal/types";
import { shortDate } from "@/lib/journal/dates";
import { spectrum } from "@/lib/spectrum";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ date: string }> };

async function find(params: Props["params"]) {
  const { date } = await params;
  const all = published(await getJournal());
  const index = all.findIndex((e) => e.date === date);
  return { all, index, entry: all[index] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { entry } = await find(params);
  return entry ? { title: entry.title, description: entry.overview.slice(0, 160) } : { title: "Journal" };
}

export default async function JournalEntry({ params }: Props) {
  const { all, index, entry } = await find(params);
  if (!entry) notFound();
  const previous = all[index - 1];
  const next = all[index + 1];
  const related = all.filter((e) => entry.related.includes(e.id) && e.id !== entry.id);
  // Reading pages sit on the green side of the brand's colour journey.
  const tone = Object.entries(spectrum(0.78)).map(([k, v]) => `${k}:${v}`).join(";");

  return (
    <>
      <style>{`:root{${tone};--red:.3;--green:.8}`}</style>
      <div aria-hidden className="atmosphere">
        <div className="light light-red" />
        <div className="light light-green" />
      </div>
      <Nav />
      <main className="journal-page shell pt-32 pb-24">
        <a href={`/?month=${entry.date.slice(0, 7)}#research`} className="nav-link mb-14 inline-block">Back to calendar</a>
        <Article entry={entry} />
        {related.length > 0 && (
          <section className="border-t border-line py-14">
            <h2 className="font-serif text-2xl text-accent italic">Related entries</h2>
            <ul className="mt-6">
              {related.map((r) => (
                <li key={r.id}>
                  <a href={`/journal/${r.date}`} className="grid gap-2 border-b border-line py-6 hover:text-accent lg:grid-cols-12">
                    <span className="text-sm text-muted lg:col-span-3">{shortDate(r.date)}</span>
                    <span className="font-serif text-2xl lg:col-span-8 lg:col-start-5">{r.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <nav aria-label="Journal entries" className="grid gap-8 border-y border-line py-10 sm:grid-cols-2">
          {[["Previous entry", previous, ""], ["Next entry", next, "sm:text-right"]].map(([label, e, align]) => {
            const item = e as typeof previous;
            return (
              <div key={label as string} className={align as string}>
                {item && (
                  <a href={`/journal/${item.date}`} className="group block">
                    <span className="text-sm text-muted">{label as string}, {shortDate(item.date)}</span>
                    <span className="mt-2 block font-serif text-2xl group-hover:text-accent">{item.title}</span>
                  </a>
                )}
              </div>
            );
          })}
        </nav>
        <p className="mt-10 text-sm text-muted">Educational content, not investment advice. Trading involves risk of loss.</p>
      </main>
    </>
  );
}
