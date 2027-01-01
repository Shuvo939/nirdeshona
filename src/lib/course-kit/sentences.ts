/**
 * A paragraph in its sentences, every letter kept (joined they are the paragraph again). A mark ends one only before a space and
 * a capital, a figure or an opening quotation mark, and never after a title or an initial.
 */
export function inSentences(text: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (const m of text.matchAll(/[.!?…]["'”’)]*\s+(?=["'“‘(]*[A-Z0-9])/g)) {
    const end = m.index + m[0].length;
    if (/(?:^|[\s("“'‘])(?:Mr|Mrs|Ms|Dr|Prof|Md|St|No|Sir?|[A-Z])\.$/.test(text.slice(from, m.index + 1))) continue;
    out.push(text.slice(from, end));
    from = end;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}
