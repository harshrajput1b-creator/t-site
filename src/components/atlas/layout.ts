import type { ViewNode } from "@/lib/atlas/types";

export type Placed = {
  id: string;
  x: number;
  y: number;
  depth: number;
  angle: number;
  tone: number; // 0 red, 1 green
  open: boolean; // shown with a label
};

const rad = (deg: number) => (deg * Math.PI) / 180;

export const childrenOf = (nodes: ViewNode[], id: string | null) => nodes.filter((n) => n.parentId === id);

export function pathTo(nodes: ViewNode[], id: string | null): string[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const path: string[] = [];
  for (let n = id ? byId.get(id) : undefined; n && !path.includes(n.id); n = n.parentId ? byId.get(n.parentId) : undefined)
    path.unshift(n.id);
  return path;
}

/**
 * Radial layout. Categories run from the left (red) to the right (green).
 * Unopened topics sit close to their parent as small points; opened ones fan out.
 */
export function layout(nodes: ViewNode[], expanded: Set<string>, portrait: boolean): Map<string, Placed> {
  const out = new Map<string, Placed>();
  const roots = childrenOf(nodes, null);
  const rx = portrait ? 165 : 390;
  const ry = portrait ? 310 : 250;

  const fan = (parent: Placed) => {
    const kids = childrenOf(nodes, parent.id);
    const open = expanded.has(parent.id);
    const spread = open ? Math.min(230, 34 * kids.length) : Math.min(150, 26 * kids.length);
    kids.forEach((kid, i) => {
      const angle = parent.angle + (kids.length === 1 ? 0 : -spread / 2 + (spread * i) / (kids.length - 1));
      // Alternate the radius so neighbouring labels do not collide.
      const distance = open ? (i % 2 ? 290 : 190) + Math.max(0, kids.length - 8) * 10 : i % 2 ? 80 : 62;
      const placed: Placed = {
        id: kid.id,
        x: parent.x + Math.cos(rad(angle)) * distance,
        y: parent.y + Math.sin(rad(angle)) * distance,
        depth: parent.depth + 1,
        angle,
        tone: parent.tone,
        open,
      };
      out.set(kid.id, placed);
      if (open) fan(placed);
    });
  };

  roots.forEach((node, i) => {
    const angle = 180 + (360 / roots.length) * i + (roots.length > 2 ? 360 / roots.length / 2 : 0);
    const x = Math.cos(rad(angle)) * rx;
    const placed: Placed = { id: node.id, x, y: Math.sin(rad(angle)) * ry, depth: 1, angle, tone: (x / rx + 1) / 2, open: true };
    out.set(node.id, placed);
    fan(placed);
  });
  return out;
}
