"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { longDate, monthName, shiftMonth, shortDate, weeks } from "@/lib/journal/dates";
import "./journal.css";

type Summary = { date: string; title: string; market: string; session: string; overview: string };
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function Calendar({ entries, today: serverToday }: { entries: Summary[]; today: string }) {
  const [today, setToday] = useState(serverToday);
  const [month, setMonth] = useState(serverToday.slice(0, 7));
  const [picked, setPicked] = useState<string | null>(null);
  const [peek, setPeek] = useState<string | null>(null);

  useEffect(() => {
    // "Today" follows the visitor's own clock; ?month= restores the month they were reading.
    const local = new Intl.DateTimeFormat("en-CA").format(new Date());
    const asked = new URLSearchParams(location.search).get("month");
    setToday(local);
    setMonth(asked && /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : local.slice(0, 7));
  }, []);

  const byDate = new Map(entries.map((e) => [e.date, e]));
  const inMonth = entries.filter((e) => e.date.startsWith(month));
  const shownDate = peek ?? picked;
  const entry = shownDate ? byDate.get(shownDate) : inMonth.at(-1);
  const nearest = entries.filter((e) => e.date < (shownDate ?? `${month}-01`)).at(-1) ?? entries.find((e) => e.date > (shownDate ?? `${month}-31`));
  const go = (next: string) => { setMonth(next); setPicked(null); setPeek(null); };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
        <h2 className="display heading">The Market Journal</h2>
        <p className="max-w-[40ch] leading-loose text-muted">
          A dated record of market observations, analysis and lessons. Select a marked date to read it.
        </p>
      </div>

      <div className="grid gap-x-14 gap-y-10 pt-10 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        <div className="lg:col-span-4">
          <p aria-live="polite" className="font-serif leading-none">
            <span className="block text-[clamp(3rem,5vw,4.5rem)] font-light tracking-tight">{monthName(month)}</span>
            <span className="mt-2 block text-2xl text-accent italic">{month.slice(0, 4)}</span>
          </p>
          <div className="mt-6 flex gap-6">
            <button type="button" className="nav-link cursor-pointer" onClick={() => go(shiftMonth(month, -1))}>Previous month</button>
            <button type="button" className="nav-link cursor-pointer" onClick={() => go(shiftMonth(month, 1))}>Next month</button>
            {month !== today.slice(0, 7) && (
              <button type="button" className="nav-link cursor-pointer" onClick={() => go(today.slice(0, 7))}>Today</button>
            )}
          </div>
        </div>

        <div className="order-last min-h-64 border-t border-line pt-7 lg:order-none lg:col-span-4 lg:col-start-1 lg:row-start-2">
            <AnimatePresence mode="wait">
              <motion.div key={entry?.date ?? shownDate ?? month} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                {entry ? (
                  <a href={`/journal/${entry.date}`} className="group block">
                    <span className="text-sm text-muted">{longDate(entry.date)}</span>
                    <span className="mt-3 block font-serif text-3xl leading-tight group-hover:text-accent">{entry.title}</span>
                    <span className="mt-3 block text-sm text-accent">{[entry.market, entry.session].filter(Boolean).join(", ")}</span>
                    <span className="mt-3 line-clamp-3 leading-relaxed text-muted">{entry.overview}</span>
                    <span className="journal-read mt-5 inline-block text-sm">Read the entry</span>
                  </a>
                ) : (
                  <>
                    <p className="font-serif text-3xl leading-tight text-muted italic">
                      {shownDate ? `Nothing recorded on ${shortDate(shownDate)}.` : `No entries in ${monthName(month)} yet.`}
                    </p>
                    <p className="mt-4 leading-relaxed text-muted">
                      {entries.length ? "Marked dates hold published entries." : "The first journal entry is being prepared."}
                    </p>
                    {nearest && (
                      <a href={`/journal/${nearest.date}`} className="nav-link mt-4 inline-block">Read the entry from {shortDate(nearest.date)}</a>
                    )}
                  </>
                )}
              </motion.div>
            </AnimatePresence>
        </div>

        <div className="lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
          <div className="grid grid-cols-7" aria-hidden>
            {DAYS.map((d) => (
              <span key={d} className="pb-4 font-serif text-sm text-muted italic sm:pl-3">{d.slice(0, 3)}</span>
            ))}
          </div>
          <motion.div key={month} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }} className="journal-grid" onMouseLeave={() => setPeek(null)}>
            {weeks(month).map((date) => {
              const found = byDate.get(date);
              const outside = !date.startsWith(month);
              const day = Number(date.slice(8));
              const cls = `journal-day ${outside ? "is-outside" : ""} ${date === today ? "is-today" : ""} ${found ? "has-entry" : ""} ${picked === date ? "is-picked" : ""}`;
              const label = `${longDate(date)}${date === today ? ", today" : ""}`;
              if (outside) return <span key={date} className={cls} aria-hidden><span className="journal-num">{day}</span></span>;
              return found ? (
                <a key={date} href={`/journal/${date}`} className={cls} aria-label={`${label}. Read: ${found.title}`} onMouseEnter={() => setPeek(date)} onFocus={() => setPeek(date)} onBlur={() => setPeek(null)}>
                  <span className="journal-num">{day}</span>
                  <span className="journal-caption">{found.title}</span>
                </a>
              ) : (
                <button key={date} type="button" className={cls} aria-label={`${label}. No entry`} aria-pressed={picked === date} onClick={() => setPicked(date)} onMouseEnter={() => setPeek(null)}>
                  <span className="journal-num">{day}</span>
                </button>
              );
            })}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
