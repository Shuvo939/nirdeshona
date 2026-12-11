/*
 * Syllabus tree rules (pure; lib/syllabus/index.ts does the database work).
 * Below a subject: papers → chapters → topics, any depth, none mandatory.
 * Every node stores `path` = "/<root id>/…/<own id>/", so "this node and everything below" is one
 * prefix match (`path like '<path>%'`) on an index.
 */

export type SyllabusKind = "paper" | "chapter" | "topic";
export const KINDS: SyllabusKind[] = ["paper", "chapter", "topic"];
export const NAME_MAX = 160;

export type FlatNode = { id: string; parentId: string | null; sort: number; nameBn: string; path?: string };
export type TreeNode<T extends FlatNode> = T & { children: TreeNode<T>[]; depth: number };

/** Path of a node given its parent's path (null = a top-level node under the subject). */
export function childPath(parentPath: string | null, id: string): string {
  return `${parentPath ?? "/"}${id}/`;
}

/** The ids on a path, root first. */
export function pathIds(path: string): string[] {
  return path.split("/").filter(Boolean);
}

/** A node can't move under itself or anything below it. */
export function canMoveUnder(nodePath: string, newParentPath: string | null): boolean {
  return newParentPath === null || !newParentPath.startsWith(nodePath);
}

/** New path for a node (or a descendant) when the moved node's path changes from `from` to `to`. */
export function rebase(path: string, from: string, to: string): string {
  return path.startsWith(from) ? to + path.slice(from.length) : path;
}

/** What a new child usually is: under a paper a chapter, under a chapter a topic. */
export function defaultChildKind(parent: SyllabusKind | null): SyllabusKind {
  return parent === "paper" ? "chapter" : parent === "chapter" || parent === "topic" ? "topic" : "chapter";
}

/** Nest flat rows by parentId, siblings by sort then name. Orphans (parent missing) become roots. */
export function buildTree<T extends FlatNode>(rows: T[]): TreeNode<T>[] {
  const byId = new Map<string, TreeNode<T>>();
  for (const r of rows) byId.set(r.id, { ...r, children: [], depth: 0 });
  const roots: TreeNode<T>[] = [];
  for (const n of byId.values()) {
    const p = n.parentId ? byId.get(n.parentId) : undefined;
    if (p) p.children.push(n);
    else roots.push(n);
  }
  const order = (list: TreeNode<T>[], depth: number) => {
    list.sort((a, b) => a.sort - b.sort || a.nameBn.localeCompare(b.nameBn));
    for (const n of list) {
      n.depth = depth;
      order(n.children, depth + 1);
    }
  };
  order(roots, 0);
  return roots;
}

/** Depth-first list (for indented selects and the editor), each with its depth. */
export function flatten<T extends FlatNode>(tree: TreeNode<T>[]): TreeNode<T>[] {
  const out: TreeNode<T>[] = [];
  const walk = (list: TreeNode<T>[]) => {
    for (const n of list) {
      out.push(n);
      walk(n.children);
    }
  };
  walk(tree);
  return out;
}

/** "Paper 1 › Chapter 3 › Topic" for a node, from a lookup of every node's name. */
export function trail(path: string, names: Map<string, string>, sep = " › "): string {
  return pathIds(path)
    .map((id) => names.get(id))
    .filter(Boolean)
    .join(sep);
}

/** Swap a node with its neighbour among siblings: returns the new sort values to write, or null at the edge. */
export function swapSort(siblings: { id: string; sort: number }[], id: string, dir: "up" | "down"): { id: string; sort: number }[] | null {
  const list = [...siblings].sort((a, b) => a.sort - b.sort);
  const i = list.findIndex((s) => s.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return null;
  [list[i], list[j]] = [list[j], list[i]];
  return list.map((s, k) => ({ id: s.id, sort: k }));
}
