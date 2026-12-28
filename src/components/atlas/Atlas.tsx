"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { spectrum } from "@/lib/spectrum";
import type { ViewNode } from "@/lib/atlas/types";
import { childrenOf, layout, pathTo, type Placed } from "./layout";
import { Panel } from "./Panel";

type Camera = { x: number; y: number; k: number };
const MIN = 0.25;
const MAX = 2.4;
const clampK = (k: number) => Math.min(MAX, Math.max(MIN, k));
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const curve = (a: { x: number; y: number }, b: { x: number; y: number }, bend = 0.08) =>
  `M${a.x},${a.y} Q${(a.x + b.x) / 2 - (b.y - a.y) * bend},${(a.y + b.y) / 2 + (b.x - a.x) * bend} ${b.x},${b.y}`;

export function Atlas({ nodes }: { nodes: ViewNode[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [selected, setSelected] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const [index, setIndex] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [cam, setCam] = useState<Camera>({ x: 0, y: 0, k: 0.6 });
  const camRef = useRef(cam);
  camRef.current = cam;
  const tone = useRef({ t: 0.5 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(false);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const portrait = size.w < size.h;
  const path = useMemo(() => pathTo(nodes, selected), [nodes, selected]);
  const expanded = useMemo(() => new Set(path), [path]);
  const placed = useMemo(() => layout(nodes, expanded, portrait), [nodes, expanded, portrait]);
  const node = selected ? byId.get(selected) : undefined;

  const related = useMemo(() => {
    if (!node) return [];
    const ids = new Set([...node.related, ...nodes.filter((n) => n.related.includes(node.id)).map((n) => n.id)]);
    return nodes.filter((n) => ids.has(n.id));
  }, [node, nodes]);

  const tween = useRef<object | null>(null);
  const stopFlight = () => { if (tween.current) gsap.killTweensOf(tween.current); };
  const fly = useCallback((to: Camera) => {
    stopFlight();
    const proxy = { ...camRef.current };
    tween.current = proxy;
    gsap.to(proxy, { ...to, duration: still() ? 0 : 1.1, ease: "power3.inOut", onUpdate: () => setCam({ ...proxy }) });
  }, []);

  /** Frame the current branch (or the whole atlas) in the space the panel leaves free. */
  const frame = useCallback(() => {
    if (!size.w) return;
    const focus = selected && childrenOf(nodes, selected).length ? selected : path.at(-2) ?? selected;
    const points: { x: number; y: number }[] = focus
      ? [placed.get(focus)!, ...childrenOf(nodes, focus).map((n) => placed.get(n.id)!)]
      : [{ x: 0, y: 0 }, ...childrenOf(nodes, null).map((n) => placed.get(n.id)!)];
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const wide = size.w >= 900;
    const freeW = size.w - (panel && wide ? Math.min(520, size.w * 0.42) : 0);
    // On phones, leave room for the heading above and the controls below.
    const top = wide || panel ? 0 : 80;
    const freeH = panel && !wide ? size.h * 0.34 : size.h - top * 1.8;
    const pad = wide ? 200 : panel ? 230 : 150;
    const k = clampK(Math.min(freeW / (Math.max(...xs) - Math.min(...xs) + pad), freeH / (Math.max(...ys) - Math.min(...ys) + (wide ? 170 : 110)), focus ? 1.15 : 1));
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
    const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    fly({ k, x: freeW / 2 - cx * k, y: top + freeH / 2 - cy * k });
  }, [size, selected, path, placed, nodes, panel, fly]);

  // Reframe on selection, panel or size changes only, so manual panning is kept otherwise.
  useEffect(() => { frame(); }, [selected, size.w, size.h, nodes]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (panel) frame(); }, [panel]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = stage.current!;
    const observer = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    observer.observe(el);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      stopFlight();
      const box = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - box.left, e.clientY - box.top);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    const start = new URLSearchParams(location.search).get("topic");
    if (start && byId.has(start)) { setSelected(start); setPanel(true); }
    return () => { observer.disconnect(); el.removeEventListener("wheel", wheel); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The brand colours follow the branch being explored.
  useEffect(() => {
    const target = selected ? placed.get(path[0])?.tone ?? 0.5 : 0.5;
    gsap.to(tone.current, {
      t: target,
      duration: still() ? 0 : 1.2,
      overwrite: true,
      onUpdate: () => {
        for (const [k, v] of Object.entries(spectrum(tone.current.t))) document.documentElement.style.setProperty(k, v);
        if (!selected) {
          document.documentElement.style.setProperty("--red", ".75");
          document.documentElement.style.setProperty("--green", ".75");
        }
      },
    });
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  function zoomAt(factor: number, px: number, py: number) {
    setCam((c) => {
      const k = clampK(c.k * factor);
      return { k, x: px - ((px - c.x) / c.k) * k, y: py - ((py - c.y) / c.k) * k };
    });
  }
  const zoom = (factor: number) => { stopFlight(); zoomAt(factor, size.w / 2, size.h / 2); };

  const keepUrl = (id: string | null) => {
    const url = new URL(location.href);
    if (id) url.searchParams.set("topic", id); else url.searchParams.delete("topic");
    history.replaceState(history.state, "", url);
  };
  const select = (id: string) => { setSelected(id); setPanel(true); setIndex(false); keepUrl(id); };
  const close = () => {
    setPanel(false); // the camera stays exactly where the visitor left it
    document.getElementById(`node-${selected}`)?.focus({ preventScroll: true });
  };
  const overview = () => {
    setPanel(false); setIndex(false); keepUrl(null);
    if (selected) setSelected(null); else frame();
  };

  const down = (e: React.PointerEvent) => {
    stopFlight();
    if (pointers.current.size === 0) dragged.current = false;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const move = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
    if (!dragged.current && !other && Math.hypot(next.x - prev.x, next.y - prev.y) < 5) return;
    if (!dragged.current) { dragged.current = true; e.currentTarget.setPointerCapture(e.pointerId); }
    pointers.current.set(e.pointerId, next);
    if (other) {
      const box = stage.current!.getBoundingClientRect();
      const before = Math.hypot(prev.x - other.x, prev.y - other.y) || 1;
      zoomAt(Math.hypot(next.x - other.x, next.y - other.y) / before, (next.x + other.x) / 2 - box.left, (next.y + other.y) / 2 - box.top);
    } else setCam((c) => ({ ...c, x: c.x + next.x - prev.x, y: c.y + next.y - prev.y }));
  };
  const up = (e: React.PointerEvent) => pointers.current.delete(e.pointerId);

  const keys = (e: React.KeyboardEvent) => {
    const pan: Record<string, [number, number]> = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] };
    if (e.key === "Escape") return panel ? close() : index ? setIndex(false) : overview();
    if ((e.target as HTMLElement).closest(".atlas-panel")) return;
    if (pan[e.key]) { e.preventDefault(); stopFlight(); setCam((c) => ({ ...c, x: c.x + pan[e.key][0], y: c.y + pan[e.key][1] })); }
    if (e.key === "+" || e.key === "=") zoom(1.25);
    if (e.key === "-") zoom(0.8);
  };

  const lit = hover ?? selected;
  const linked = new Set(lit ? [...pathTo(nodes, lit), lit, ...childrenOf(nodes, lit).map((n) => n.id), ...related.map((n) => n.id)] : []);
  const colour = (p: Placed) => spectrum(p.tone)["--accent"];
  const origin = { x: 0, y: 0 };

  const tree = (parent: string | null) => (
    <ul className={parent ? "ml-4 border-l border-line pl-4" : "space-y-5"}>
      {childrenOf(nodes, parent).map((n) => (
        <li key={n.id}>
          <button type="button" onClick={() => select(n.id)} className={`cursor-pointer py-1 text-left hover:text-accent ${parent ? "text-muted" : "font-serif text-2xl"}`}>
            {n.title}
          </button>
          {tree(n.id)}
        </li>
      ))}
    </ul>
  );

  return (
    <div className={`atlas ${panel ? "has-panel" : ""}`} onKeyDown={keys}>
      <div ref={stage} className="atlas-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <svg width="100%" height="100%" role="group" aria-label="Map of trading concepts. Arrow keys pan, plus and minus zoom.">
          <g transform={`translate(${cam.x} ${cam.y}) scale(${cam.k})`} style={{ ["--k" as string]: cam.k }}>
            {[170, 330, 520, 760].map((r) => (
              <ellipse key={r} rx={portrait ? r * 0.7 : r * 1.4} ry={portrait ? r * 1.2 : r * 0.85} className="atlas-orbit" />
            ))}
            {nodes.map((n) => {
              const p = placed.get(n.id);
              if (!p) return null;
              const from = n.parentId ? placed.get(n.parentId)! : origin;
              const on = linked.has(n.id) && (!n.parentId || linked.has(n.parentId));
              return (
                <path key={`${n.id}-${n.parentId}`} d={curve(from, p)} pathLength={1} className="atlas-line"
                  style={{ stroke: colour(p), opacity: on ? 0.9 : lit ? 0.12 : p.open ? 0.4 : 0.2 }} />
              );
            })}
            {node && related.map((r) => placed.get(r.id) && (
              <path key={`rel-${node.id}-${r.id}`} d={curve(placed.get(node.id)!, placed.get(r.id)!, 0.22)} className="atlas-related" />
            ))}

            <g className="atlas-node" tabIndex={0} role="button" aria-label="Market knowledge: view the whole atlas"
              onClick={() => !dragged.current && overview()} onKeyDown={(e) => e.key === "Enter" && overview()}>
              <circle r={62} className="atlas-core" />
              <circle r={50} className="atlas-core-ring" />
              <g transform="translate(-20 -22) scale(.333)" fill="url(#atlas-mark)">
                <path d="M0 0H120L104 22H16Z" /><path d="M46 27H58.5V132H46Z" /><path d="M61.5 27H74V132H61.5Z" />
              </g>
              <text y={90} textAnchor="middle" className="atlas-label atlas-root">Market knowledge</text>
            </g>
            <defs>
              <linearGradient id="atlas-mark" x1="0" y1="0" x2="1" y2="1">
                <stop offset=".15" stopColor={spectrum(0)["--mark-top"]} />
                <stop offset=".9" stopColor={spectrum(1)["--mark-top"]} />
              </linearGradient>
            </defs>

            {nodes.map((n, i) => {
              const p = placed.get(n.id);
              if (!p) return null;
              const count = childrenOf(nodes, n.id).length;
              const shown = p.open || linked.has(n.id);
              const main = p.depth === 1;
              const side = Math.cos((p.angle * Math.PI) / 180);
              const anchor = main || Math.abs(side) < 0.35 ? "middle" : side > 0 ? "start" : "end";
              const dim = lit && !linked.has(n.id);
              return (
                <g key={n.id} id={`node-${n.id}`} className="atlas-node" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}
                  tabIndex={shown ? 0 : -1} role="button" aria-label={n.title} aria-pressed={selected === n.id} aria-hidden={!shown}
                  onClick={() => !dragged.current && select(n.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), select(n.id))}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n.id)} onPointerLeave={() => setHover(null)}>
                  <g className="atlas-enter" style={{ animationDelay: `${Math.min(i * 30, 900)}ms`, opacity: dim ? 0.3 : 1 }}>
                    <circle r={22} fill="transparent" />
                    {(main || selected === n.id) && <circle r={main ? 17 : 12} fill="none" stroke={colour(p)} strokeOpacity={selected === n.id ? 0.9 : 0.35} />}
                    <circle className="atlas-dot" r={main ? 6 : shown ? 4.5 : 2.5} fill={colour(p)} />
                    {count > 0 && !main && p.open && <circle r={9} fill="none" stroke={colour(p)} strokeOpacity={0.4} strokeDasharray="2 3" />}
                    {shown && (
                      <text className={`atlas-label ${main ? "atlas-main" : ""}`} textAnchor={anchor}
                        x={anchor === "start" ? 14 : anchor === "end" ? -14 : 0}
                        y={main ? (p.y > 0 ? 42 : -32) : anchor === "middle" ? (side && p.y > 0 ? 30 : -18) : 5}>
                        {n.title}
                      </text>
                    )}
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="atlas-title">
        <h1 className="display text-3xl sm:text-4xl">Market Atlas</h1>
        <p className="mt-2 hidden text-sm text-muted sm:block">Select a concept. Drag to move, scroll or pinch to zoom.</p>
      </div>
      <div className="atlas-controls">
        <button type="button" onClick={() => setIndex(!index)} aria-expanded={index}>Index</button>
        <button type="button" onClick={overview}>Whole atlas</button>
        <button type="button" onClick={() => zoom(0.8)} aria-label="Zoom out">−</button>
        <button type="button" onClick={() => zoom(1.25)} aria-label="Zoom in">+</button>
      </div>
      {index && (
        <nav aria-label="Atlas index" className="atlas-index">{nodes.length ? tree(null) : <p>No topics yet.</p>}</nav>
      )}
      <AnimatePresence>
        {panel && node && (
          <Panel key="panel" node={node} trail={path.slice(0, -1).map((id) => byId.get(id)!)}
            children={childrenOf(nodes, node.id)} related={related} onSelect={select} onClose={close} />
        )}
      </AnimatePresence>
    </div>
  );
}
