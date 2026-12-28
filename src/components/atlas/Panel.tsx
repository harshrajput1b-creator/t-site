"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { ViewNode } from "@/lib/atlas/types";

/** A YouTube player that loads only when asked. */
function Video({ id, title }: { id: string; title: string }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="relative aspect-video border border-line bg-black">
      {play ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" onClick={() => setPlay(true)} aria-label={`Play ${title}`} className="group absolute inset-0 cursor-pointer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 group-hover:opacity-100" />
          <span className="button button-solid absolute bottom-4 left-4">Play video</span>
        </button>
      )}
    </div>
  );
}

/** Plain text with blank lines between paragraphs; a line starting "## " is a subheading. */
function Body({ text }: { text: string }) {
  return text.split(/\n\s*\n/).map((block, i) =>
    block.startsWith("## ") ? (
      <h3 key={i} className="pt-3 font-serif text-2xl">{block.slice(3)}</h3>
    ) : (
      <p key={i} className="leading-loose whitespace-pre-line text-ink/85">{block}</p>
    ),
  );
}

export function Panel({ node, trail, children, related, onSelect, onClose }: {
  node: ViewNode;
  trail: ViewNode[];
  children: ViewNode[];
  related: ViewNode[];
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [node.id]);
  const empty = !node.body && !node.videos.length && !node.images.length && !node.pdfs.length;

  const list = (label: string, items: ViewNode[]) =>
    items.length > 0 && (
      <section>
        <h3 className="font-serif text-xl">{label}</h3>
        <ul className="mt-3 border-t border-line">
          {items.map((r) => (
            <li key={r.id} className="border-b border-line">
              <button type="button" onClick={() => onSelect(r.id)} className="w-full cursor-pointer py-3 text-left text-muted transition-all duration-300 hover:pl-2 hover:text-accent">
                {r.title}
              </button>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <motion.aside
      aria-label={node.title}
      className="atlas-panel"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.1, 1] }}
    >
      <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-3 sm:px-9">
        <p className="truncate text-sm text-muted">{trail.map((t) => t.title).join(" / ") || "Market knowledge"}</p>
        <button type="button" onClick={onClose} className="nav-link shrink-0 cursor-pointer">Back to map</button>
      </div>
      <div ref={scroller} className="space-y-8 overflow-y-auto overscroll-contain px-6 py-8 sm:px-9">
        <div>
          <h2 ref={heading} tabIndex={-1} className="display text-4xl outline-none sm:text-5xl">{node.title}</h2>
          {node.description && <p className="mt-4 font-serif text-xl leading-relaxed text-muted">{node.description}</p>}
        </div>
        {node.body && <div className="space-y-5"><Body text={node.body} /></div>}
        {node.videos.map((v, i) => <Video key={v} id={v} title={`${node.title}, video ${i + 1}`} />)}
        {node.images.map((img) => (
          <figure key={img.url}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={img.title} loading="lazy" className="w-full border border-line" />
            {img.title && <figcaption className="mt-2 text-sm text-muted">{img.title}</figcaption>}
          </figure>
        ))}
        {node.pdfs.length > 0 && (
          <section>
            <h3 className="font-serif text-xl">Reading material</h3>
            <ul className="mt-3 border-t border-line">
              {node.pdfs.map((p) => (
                <li key={p.url} className="border-b border-line">
                  <a href={p.url} target="_blank" rel="noreferrer" className="flex justify-between gap-4 py-3 hover:text-accent">
                    <span>{p.title || "Document"}</span><span className="text-sm text-muted">PDF</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {empty && <p className="border-y border-line py-5 text-muted">The full lesson is being prepared.</p>}
        {list("Within this topic", children)}
        {list("Connected ideas", related)}
        <p className="text-sm text-muted">Educational content, not investment advice. Trading involves risk of loss.</p>
      </div>
    </motion.aside>
  );
}
