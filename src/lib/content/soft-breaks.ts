/*
 * Group posts were plain text, where one Enter is a new line; in Markdown a single newline is a
 * space. Before rendering a post as Markdown, single newlines outside code blocks and tables become
 * hard line breaks, so old posts read as written and new (editor) posts are unchanged.
 */
export function softBreaks(md: string): string {
  const lines = md.split("\n");
  let fence = false;
  return lines
    .map((line, i) => {
      if (/^\s*(```|~~~)/.test(line)) fence = !fence;
      const next = lines[i + 1];
      if (fence || next === undefined || !line.trim() || !next.trim()) return line;
      if (/^\s*\|/.test(line) || /^\s*\|/.test(next) || /^\s*(```|~~~)/.test(next) || /\s{2}$/.test(line) || /\\$/.test(line)) return line;
      return `${line}  `;
    })
    .join("\n");
}
