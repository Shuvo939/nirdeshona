/**
 * The editor's Markdown, made safe for the public page: a table always has an empty line before and
 * after it (GFM drops a table that follows a line of text directly). Code blocks are left alone.
 */
export function tidyMarkdown(md: string): string {
  const lines = md.split("\n");
  const out: string[] = [];
  let fence: string | null = null;
  const isRow = (l: string) => /^\s{0,3}\|/.test(l);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const f = /^\s{0,3}(`{3,}|~{3,})/.exec(l);
    if (f) {
      if (!fence) fence = f[1][0];
      else if (f[1][0] === fence) fence = null;
      out.push(l);
      continue;
    }
    if (!fence && isRow(l)) {
      const prev = out[out.length - 1];
      // A table starts here (its next line is the |---| row) right after text: open a gap.
      if (prev !== undefined && prev.trim() !== "" && !isRow(prev) && /^\s{0,3}\|?[\s:|-]*-[\s:|-]*\|?\s*$/.test(lines[i + 1] ?? "")) out.push("");
    } else if (!fence && l.trim() !== "" && out.length && isRow(out[out.length - 1])) {
      out.push(""); // text right after a table
    }
    out.push(l);
  }
  // At most one empty line between blocks (outside code), and none at the end.
  const joined: string[] = [];
  fence = null;
  let blank = 0;
  for (const l of out) {
    const f = /^\s{0,3}(`{3,}|~{3,})/.exec(l);
    if (f) fence = fence ? (f[1][0] === fence ? null : fence) : f[1][0];
    if (!fence && !f && l.trim() === "") {
      if (++blank > 1) continue;
    } else blank = 0;
    joined.push(l);
  }
  return joined.join("\n").replace(/\s+$/, "");
}

type MdNode = { type: string; value?: string; children?: MdNode[] };

/**
 * remark plugin for the public page: `<br>` (a line break inside a table cell, which GFM writes as
 * HTML) becomes a real line break. Any other HTML stays text, as before (no raw HTML on the site).
 */
export function remarkBr() {
  const walk = (node: MdNode) => {
    if (!node.children) return;
    node.children = node.children.map((c) => (c.type === "html" && /^<br\s*\/?>$/i.test(c.value?.trim() ?? "") ? { type: "break" } : c));
    for (const c of node.children) walk(c);
  };
  return (tree: MdNode) => walk(tree);
}
