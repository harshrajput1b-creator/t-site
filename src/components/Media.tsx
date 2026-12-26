"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import type { Video } from "@/lib/types";
import { formatDate } from "@/lib/format";

export function Media({ videos, channel }: { videos: Video[]; channel: string }) {
  const featured = videos.find((v) => v.featured) ?? videos[0];
  const [activeId, setActiveId] = useState(featured?.youtubeId);
  const [playing, setPlaying] = useState(false);
  const [category, setCategory] = useState("All");

  const active = videos.find((v) => v.youtubeId === activeId) ?? featured;
  const categories = ["All", ...new Set(videos.map((v) => v.category))];
  const shown = category === "All" ? videos : videos.filter((v) => v.category === category);

  const play = (id: string) => {
    setActiveId(id);
    setPlaying(true);
    document.getElementById("player")?.scrollIntoView({ block: "center" });
  };

  return (
    <section id="media" className="shell section">
      <h2 data-reveal className="display heading max-w-[14ch]">Lessons, explained clearly.</h2>

      {!active ? (
        <div className="mt-16 flex aspect-video max-h-[28rem] w-full items-center justify-center border border-line bg-surface p-8 text-center">
          <p className="max-w-[34ch] font-serif text-2xl">
            Videos will appear here as they are published.
            {channel && (
              <a href={channel} target="_blank" rel="noreferrer" className="nav-link mt-6 block font-sans text-base">
                Visit the YouTube channel
              </a>
            )}
          </p>
        </div>
      ) : (
        <>
          <article id="player" className="mt-16 grid gap-8 lg:grid-cols-12">
            <div className="relative aspect-video border border-line bg-black lg:col-span-8">
              {playing ? (
                <iframe
                  key={active.youtubeId}
                  className="absolute inset-0 h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${active.youtubeId}?autoplay=1&rel=0`}
                  title={active.title}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 cursor-pointer" aria-label={`Play ${active.title}`}>
                  <Image
                    src={`https://i.ytimg.com/vi/${active.youtubeId}/hqdefault.jpg`}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 66vw, 100vw"
                    className="object-cover opacity-80 transition-opacity duration-500 group-hover:opacity-100"
                  />
                  <span className="button button-solid absolute bottom-5 left-5">Play video</span>
                </button>
              )}
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm text-accent">{active.category}</p>
              <h3 className="mt-3 font-serif text-3xl leading-tight">{active.title}</h3>
              <p className="mt-3 text-sm text-muted">{formatDate(active.date)}</p>
              <p className="mt-6 leading-loose whitespace-pre-line text-muted">{active.description}</p>
            </div>
          </article>

          <div role="group" aria-label="Filter by category" className="mt-20 flex flex-wrap gap-x-8 gap-y-2 border-b border-line">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`-mb-px cursor-pointer border-b py-4 text-sm ${category === c ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}
              >
                {c}
              </button>
            ))}
          </div>

          <motion.ul layout className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {shown.map((v) => (
                <motion.li layout key={v.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <button type="button" onClick={() => play(v.youtubeId)} className="group w-full cursor-pointer text-left">
                    <span className="relative block aspect-video overflow-hidden border border-line">
                      <Image
                        src={`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </span>
                    <span className="mt-5 block font-serif text-2xl leading-snug group-hover:text-accent">{v.title}</span>
                    <span className="mt-2 block text-sm text-muted">{formatDate(v.date)}</span>
                    <span className="mt-3 line-clamp-2 text-muted">{v.description}</span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </>
      )}
    </section>
  );
}
