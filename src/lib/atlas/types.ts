export type Asset = { url: string; title: string };

/** The editable fields of a topic. A published copy is kept separately from the draft. */
export type NodeData = {
  title: string;
  parentId: string | null; // null = main category
  description: string;
  body: string;
  videos: string[]; // YouTube IDs
  images: Asset[];
  pdfs: Asset[];
  related: string[];
};

export type AtlasNode = {
  id: string;
  order: number;
  archived: boolean;
  draft: NodeData;
  live: NodeData | null;
  createdAt: string;
  updatedAt: string;
};

export type ViewNode = NodeData & { id: string; order: number };

export const status = (n: AtlasNode) =>
  n.archived ? "Archived" : !n.live ? "Draft" : JSON.stringify(n.live) === JSON.stringify(n.draft) ? "Published" : "Unpublished changes";

/**
 * What a visitor sees (or, with drafts = true, what a preview shows).
 * A topic is visible only if every parent above it is visible too.
 */
export function visibleNodes(nodes: AtlasNode[], drafts = false): ViewNode[] {
  const pool = new Map<string, ViewNode>();
  for (const n of nodes) {
    const data = drafts ? n.draft : n.live;
    if (data && !n.archived) pool.set(n.id, { ...data, id: n.id, order: n.order });
  }
  const reaches = (node: ViewNode, seen = new Set<string>()): boolean => {
    if (node.parentId === null) return true;
    const parent = pool.get(node.parentId);
    if (!parent || seen.has(node.id)) return false;
    seen.add(node.id);
    return reaches(parent, seen);
  };
  const list = [...pool.values()].filter((n) => reaches(n)).sort((a, b) => a.order - b.order);
  const ids = new Set(list.map((n) => n.id));
  return list.map((n) => ({ ...n, related: n.related.filter((r) => ids.has(r)) }));
}
