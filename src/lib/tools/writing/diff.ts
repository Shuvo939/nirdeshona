/* What changed between two texts, word by word. */

export type Part = { kind: "same" | "add" | "del"; text: string };
export type DiffHow = { /** Capital and small letters are the same. */ anyCase?: boolean; /** Commas, stops and quotes don't count. */ noMarks?: boolean };

/** Words with the space after them; a line's end is a piece of its own. */
const pieces = (text: string) => text.match(/\n|[^\S\n]+|[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*|[^\s\p{L}\p{M}\p{N}]/gu) ?? [];
const isSpace = (s: string) => s !== "\n" && !s.trim();

/** The longest table one stretch may need; longer ones are first cut at words both have once. */
const ROOM = 4_000_000;

type Line = { at: number; key: string };

function walk(a: Line[], b: Line[], pairs: [number, number][]): void {
  let from = 0;
  while (from < a.length && from < b.length && a[from].key === b[from].key) pairs.push([a[from].at, b[from++].at]);
  let ae = a.length;
  let be = b.length;
  const tail: [number, number][] = [];
  while (ae > from && be > from && a[ae - 1].key === b[be - 1].key) tail.push([a[--ae].at, b[--be].at]);
  const x = a.slice(from, ae);
  const y = b.slice(from, be);
  if (x.length && y.length) {
    if (x.length * y.length <= ROOM) table(x, y, pairs);
    else anchors(x, y, pairs);
  }
  pairs.push(...tail.reverse());
}

/** The longest run of words both have, in order. */
function table(a: Line[], b: Line[], pairs: [number, number][]) {
  const w = b.length + 1;
  const t = new Uint16Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i * w + j] = a[i].key === b[j].key ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i].key === b[j].key) pairs.push([a[i++].at, b[j++].at]);
    else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++;
    else j++;
  }
}

/** Two very long texts: cut both at the words that stand once in each, in the same order, and look between. */
function anchors(a: Line[], b: Line[], pairs: [number, number][]) {
  const once = (l: Line[]) => {
    const m = new Map<string, number>();
    l.forEach((x, i) => m.set(x.key, m.has(x.key) ? -1 : i));
    return m;
  };
  const inB = once(b);
  const both = [...once(a)].flatMap(([k, i]) => (i >= 0 && (inB.get(k) ?? -1) >= 0 ? [[i, inB.get(k)!] as const] : []));
  // The longest rising chain (patience sorting).
  const tops: number[] = [];
  const before: number[] = [];
  both.forEach(([, j], n) => {
    let lo = 0;
    let hi = tops.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (both[tops[mid]][1] < j) lo = mid + 1;
      else hi = mid;
    }
    before[n] = lo ? tops[lo - 1] : -1;
    tops[lo] = n;
  });
  const chain: (readonly [number, number])[] = [];
  for (let n = tops.length ? tops.at(-1)! : -1; n >= 0; n = before[n]) chain.push(both[n]);
  // Nothing in common to hold on to: the whole stretch counts as rewritten.
  if (!chain.length) return;
  let i = 0;
  let j = 0;
  for (const [x, y] of [...chain.reverse(), [a.length, b.length] as const]) {
    walk(a.slice(i, x), b.slice(j, y), pairs);
    if (x < a.length) pairs.push([a[x].at, b[y].at]);
    i = x + 1;
    j = y + 1;
  }
}

export function diff(before: string, after: string, how: DiffHow = {}): Part[] {
  const a = pieces(before);
  const b = pieces(after);
  const line = (list: string[]): Line[] =>
    list.flatMap((s, at) => (isSpace(s) || (how.noMarks && s !== "\n" && !/[\p{L}\p{N}]/u.test(s)) ? [] : [{ at, key: (how.anyCase ? s.toLowerCase() : s).normalize("NFC") }]));
  const pairs: [number, number][] = [];
  walk(line(a), line(b), pairs);
  const out: Part[] = [];
  const put = (kind: Part["kind"], text: string) => {
    if (!text) return;
    const last = out.at(-1);
    if (last?.kind === kind) last.text += text;
    else out.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  const quiet = (s: string[]) => s.every((x) => isSpace(x) || (how.noMarks && x !== "\n" && !/[\p{L}\p{N}]/u.test(x)));
  const gap = (ai: number, bj: number) => {
    const gone = a.slice(i, ai);
    const come = b.slice(j, bj);
    // Only a space or a mark that doesn't count: shown as it is now.
    if (quiet(gone) && quiet(come)) return put("same", come.join(""));
    // The space round a changed word stands outside the colour.
    const lead = come.length && isSpace(come[0]) && gone.length && isSpace(gone[0]) ? come[0] : "";
    if (lead) put("same", lead);
    const tail = come.length > (lead ? 1 : 0) && isSpace(come.at(-1)!) && gone.length > (lead ? 1 : 0) && isSpace(gone.at(-1)!) ? come.at(-1)! : "";
    const cut = (s: string[]) => s.slice(lead ? 1 : 0, tail ? -1 : undefined).join("");
    put("del", cut(gone));
    put("add", cut(come));
    if (tail) put("same", tail);
  };
  for (const [x, y] of [...pairs, [a.length, b.length] as [number, number]]) {
    gap(x, y);
    if (y < b.length || x < a.length) put("same", b[y] ?? "");
    i = x + 1;
    j = y + 1;
  }
  return out;
}

export type DiffSum = { added: number; removed: number; same: number; /** How alike, 0–100. */ alike: number; changes: number };
export function sumOf(parts: Part[]): DiffSum {
  const words = (k: Part["kind"]) => parts.reduce((n, p) => n + (p.kind === k ? (p.text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu)?.length ?? 0) : 0), 0);
  const added = words("add");
  const removed = words("del");
  const same = words("same");
  const all = 2 * same + added + removed;
  // A word taken for another is one change, not two.
  const changes = parts.filter((p, i) => p.kind !== "same" && !(p.kind === "add" && parts[i - 1]?.kind === "del")).length;
  const alike = all ? Math.round((200 * same) / all) : 100;
  return { added, removed, same, alike: changes && alike === 100 ? 99 : alike, changes };
}
