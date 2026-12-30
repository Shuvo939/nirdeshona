/*
 * The lines of a PDF page as a person reads them (pure). A CV often has two columns, or facts and marks set
 * in a table: columns are read one after the other, and the cells of a row keep a tab between them.
 */
export type Bit = { str: string; x: number; /** Baseline, from the bottom of the page. */ y: number; w: number; /** Size of the letters. */ h: number };
type Row = { y: number; h: number; bits: Bit[] };

function rowsOf(bits: Bit[]): Row[] {
  const rows: Row[] = [];
  for (const b of [...bits].sort((p, q) => q.y - p.y || p.x - q.x)) {
    const row = rows.at(-1);
    if (row && Math.abs(row.y - b.y) < 0.45 * Math.min(row.h, b.h)) row.bits.push(b);
    else rows.push({ y: b.y, h: b.h, bits: [b] });
  }
  for (const r of rows) r.bits.sort((p, q) => p.x - q.x);
  return rows;
}

/** One row: words apart by a space, cells apart by a tab. */
function write(r: Row): string {
  let out = "";
  let end = 0;
  for (const b of r.bits) {
    const gap = b.x - end;
    if (out) out += gap > 1.8 * b.h ? "\t" : gap > 0.12 * b.h && !/\s$/.test(out) && !/^\s/.test(b.str) ? " " : "";
    out += b.str;
    end = Math.max(end, b.x + b.w);
  }
  return out.replace(/ *\t[\t ]*/g, "\t").replace(/ {2,}/g, " ").trim();
}

/** Where the page falls into two columns, or null. Facts and tables have a gap too, but their rows stand level. */
export function gutterOf(rows: Row[], width: number): number | null {
  let best: { x: number; score: number } | null = null;
  for (let x = width * 0.22; x <= width * 0.78; x += width / 100) {
    let left = 0;
    let right = 0;
    let level = 0;
    let across = 0;
    for (const r of rows) {
      if (r.bits.some((b) => b.x < x - 1 && b.x + b.w > x + 1)) {
        across++;
        continue;
      }
      const l = r.bits.some((b) => b.x < x);
      const o = r.bits.some((b) => b.x >= x);
      if (l) left++;
      if (o) right++;
      if (l && o) level++;
    }
    if (left < 5 || right < 5 || across > 0.35 * rows.length || level > 0.7 * Math.min(left, right)) continue;
    const score = Math.min(left, right) - 2 * across - level;
    if (!best || score > best.score) best = { x, score };
  }
  return best?.x ?? null;
}

export function layLines(bits: Bit[], width: number): string {
  const real = bits.filter((b) => b.str.trim());
  const rows = rowsOf(real);
  const x = gutterOf(rows, width);
  const text = (list: Row[]) => {
    const out: string[] = [];
    list.forEach((r, i) => {
      const above = list[i - 1];
      // Room above a line sets it apart from what stands before.
      if (above && above.y - r.y > 2.1 * Math.max(r.h, above.h)) out.push("");
      out.push(write(r));
    });
    return out;
  };
  if (x === null) return text(rows).join("\n");
  const out: string[] = [];
  let band: Row[] = [];
  const flush = () => {
    for (const mine of [(b: Bit) => b.x < x, (b: Bit) => b.x >= x]) {
      // Each column has its own baselines.
      const part = rowsOf(band.flatMap((r) => r.bits.filter(mine)));
      if (part.length) out.push(...text(part), "");
    }
    band = [];
  };
  for (const r of rows) {
    if (r.bits.some((b) => b.x < x - 1 && b.x + b.w > x + 1)) {
      flush();
      out.push(write(r));
    } else band.push(r);
  }
  flush();
  return out.join("\n").trim();
}
