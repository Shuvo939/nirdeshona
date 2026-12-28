/** A long answer in parts of about `size` characters, cut only between whole blocks (never in code, a table, a list or a formula). Short ones stay whole. */
export function answerParts(text: string, size = 900): string[] {
  if (text.length <= size * 1.6) return [text];
  const blocks: string[] = [];
  let fence = false;
  let maths = false;
  let open = "";
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) fence = !fence;
    else if (!fence && (line.match(/\$\$/g)?.length ?? 0) % 2 === 1) maths = !maths;
    if (!line.trim() && !fence && !maths) {
      if (open.trim()) blocks.push(open);
      open = "";
    } else open += (open ? "\n" : "") + line;
  }
  if (open.trim()) blocks.push(open);
  const isList = (b: string) => /^\s*([-*+]|\d+[.)])\s/.test(b);
  const heads = (b: string) => /^\s*(\*\*[^*\n]+\*\*:?|#{1,4} .*)\s*$/.test(b);
  const parts: string[] = [];
  for (const b of blocks) {
    const last = parts[parts.length - 1];
    const before = last?.slice(last.lastIndexOf("\n\n") + 2) ?? "";
    // A list goes on, a heading keeps what follows it, and a part isn't left tiny.
    const stay = last !== undefined && (last.length + b.length <= size || (isList(b) && isList(before)) || heads(before) || last.length < size / 3);
    if (stay) parts[parts.length - 1] = `${last}\n\n${b}`;
    else parts.push(b);
  }
  const end = parts[parts.length - 1];
  if (parts.length > 1 && end.length < size / 4) parts.splice(-2, 2, `${parts[parts.length - 2]}\n\n${end}`);
  return parts;
}
