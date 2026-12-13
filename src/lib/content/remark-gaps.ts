import { GAP_RE, MAX_GAPS } from "@/lib/exam/blanks";

/*
 * remark plugin: `[[1]]`, `[[2]]` … in question text become <nd-gap n="1"> elements, which the Markdown
 * renderer turns into answer boxes in place (components/exam/gaps.tsx). Code and math are left alone.
 * A line with only `[[box]]` becomes <nd-bank>: the question's word / piece box, drawn there.
 */

type Node = { type: string; value?: string; children?: Node[]; data?: Record<string, unknown> };

function split(value: string): Node[] | null {
  if (!value.includes("[[")) return null;
  const out: Node[] = [];
  let last = 0;
  for (const m of value.matchAll(GAP_RE)) {
    const n = Number(m[1]);
    if (n < 1 || n > MAX_GAPS) continue;
    if (m.index! > last) out.push({ type: "text", value: value.slice(last, m.index) });
    out.push({ type: "gap", data: { hName: "nd-gap", hProperties: { n: String(n) } }, children: [] });
    last = m.index! + m[0].length;
  }
  if (last === 0) return null;
  if (last < value.length) out.push({ type: "text", value: value.slice(last) });
  return out;
}

function walk(node: Node) {
  if (!node.children) return;
  const next: Node[] = [];
  for (const child of node.children) {
    // A line with only [[box]]: the word / piece box of the question goes here.
    if (child.type === "paragraph" && child.children?.length === 1 && child.children[0].type === "text" && child.children[0].value?.trim() === "[[box]]") {
      next.push({ type: "bank", data: { hName: "nd-bank" }, children: [] });
      continue;
    }
    if (child.type === "text" && child.value) {
      const parts = split(child.value);
      if (parts) {
        next.push(...parts);
        continue;
      }
    }
    if (child.type !== "code" && child.type !== "inlineCode" && child.type !== "math" && child.type !== "inlineMath") walk(child);
    next.push(child);
  }
  node.children = next;
}

export function remarkGaps() {
  return (tree: Node) => walk(tree);
}
