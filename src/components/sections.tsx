import { Mark } from "./Mark";
import type { Note } from "@/lib/types";
import { formatDate } from "@/lib/format";

export function Hero() {
  return (
    <section id="top" className="relative flex min-h-svh flex-col items-center justify-center px-6 pt-24 pb-16 text-center">
      <div data-parallax>
        <Mark className="hero-mark mx-auto h-[min(30svh,17rem)] w-auto" />
      </div>
      <h1 className="display mt-12 max-w-[16ch] text-[clamp(2.75rem,6.4vw,5.75rem)]">
        Markets, learned with discipline.
      </h1>
      <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted">
        Practical trading education from Pushpender, built on experience, patience and an honest view of risk.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <a href="#research" className="button button-solid">Explore the learning path</a>
        <a href="#media" className="button">Watch the videos</a>
      </div>
    </section>
  );
}

const ABOUT = [
  {
    title: "Philosophy",
    body: "Practical understanding before unnecessary theory. Discipline and patience before impulse. Honest guidance from experience, with no filler and no promise of profit or success.",
  },
  {
    title: "Trading approach",
    body: "Read how the market is behaving before acting on it. Decisions should be clear, deliberate and patient, never driven by impulse or the need to be in a trade.",
  },
  {
    title: "Market experience",
    body: "Some five to six years with the markets have taught Pushpender that understanding behaviour matters more than collecting information, and that consistency begins with self-control.",
  },
  {
    title: "Learning and review",
    body: "Observe closely, gain experience and review mistakes honestly. Much of his own understanding was built this way, and it remains central to what he teaches.",
  },
];

export function About() {
  return (
    <section id="about" className="shell section">
      <div className="grid gap-12 lg:grid-cols-12">
        <h2 data-reveal className="display heading lg:col-span-5">Experience first, then instruction.</h2>
        <div data-reveal className="space-y-6 lg:col-span-6 lg:col-start-7">
          <p className="font-serif text-2xl leading-normal">
            Pushpender is the trader behind T. He began at 18 and brings some five to six years of trading experience.
          </p>
          <p className="leading-loose text-muted">
            Genuine mentorship was hard to find. The courses he bought did not offer the structured guidance he
            needed, so much of his understanding came through practice, repeated mistakes and study of market
            behaviour. His aim now is to give others a clearer path.
          </p>
        </div>
      </div>
      <dl className="mt-24">
        {ABOUT.map((item) => (
          <div key={item.title} data-reveal className="row">
            <dt className="font-serif text-3xl lg:col-span-5">{item.title}</dt>
            <dd className="max-w-[58ch] leading-loose text-muted lg:col-span-6 lg:col-start-7">{item.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The middle of the journey: the mark is shown large while red gives way to green. */
export function Turn() {
  return (
    <section id="turn" aria-label="Both sides of a market" className="relative h-[180svh]">
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center px-6 text-center">
        <Mark className="h-auto w-[min(56vw,40svh,24rem)]" />
        <p className="display mt-14 max-w-[22ch] text-[clamp(1.75rem,3.4vw,2.75rem)]">
          Every position has two sides. Study both before taking one.
        </p>
      </div>
    </section>
  );
}

const METHOD = [
  ["Observe", "Watch how the market actually behaves before forming an opinion about it."],
  ["Understand", "Build practical understanding in a clear order, not from scattered information."],
  ["Practise", "Apply each lesson with patience and discipline, without rushing to act."],
  ["Review", "Examine decisions and mistakes honestly, and carry the lesson forward."],
];

export function Research({ notes }: { notes: Note[] }) {
  return (
    <section id="research" className="shell section">
      <div className="grid gap-12 lg:grid-cols-12">
        <h2 data-reveal className="display heading lg:col-span-6">A clear path, step by step.</h2>
        <p data-reveal className="max-w-[52ch] leading-loose text-muted lg:col-span-5 lg:col-start-8">
          Trading is easier to learn in a clear order. The path begins with observation and returns, again and
          again, to honest review. It offers structure, not a guarantee of results.
        </p>
      </div>

      <ol className="mt-20 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
        {METHOD.map(([title, body], i) => (
          <li key={title} data-reveal className="border-b border-line py-10 sm:pr-8">
            <span className="font-serif text-lg text-accent">{i + 1}</span>
            <h3 className="mt-6 font-serif text-3xl">{title}</h3>
            <p className="mt-4 leading-relaxed text-muted">{body}</p>
          </li>
        ))}
      </ol>

      <h3 data-reveal className="display mt-28 text-4xl">Insights and market observations</h3>
      {notes.length === 0 ? (
        <p data-reveal className="mt-8 border-t border-line pt-8 text-muted">
          The first market note is being prepared.
        </p>
      ) : (
        <div className="mt-8">
          {notes.map((note) => (
            <details key={note.id} className="group border-t border-line">
              <summary className="grid cursor-pointer list-none gap-3 py-8 lg:grid-cols-12">
                <span className="text-sm text-muted lg:col-span-3">
                  {note.kind}
                  <span className="block">{formatDate(note.date)}</span>
                </span>
                <span className="font-serif text-3xl transition-colors group-hover:text-accent lg:col-span-8">
                  {note.title}
                </span>
                <span aria-hidden className="hidden text-right text-2xl transition-transform group-open:rotate-45 lg:block">+</span>
              </summary>
              <p className="max-w-[66ch] pb-10 leading-loose whitespace-pre-line text-muted lg:ml-[25%]">{note.body}</p>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
