/** Splits A'B + (A+B)' into runs, each with or without a bar over it (one level: SVG text can't stack bars). */
export function barRuns(s: string): { t: string; bar: boolean }[] {
  const out: { t: string; bar: boolean }[] = [];
  const re = /\(([^()']+)\)'|([A-Z][₀-₉ᵢₒ]?)'|[^]/g;
  for (const m of s.matchAll(re)) {
    const bar = Boolean(m[1] ?? m[2]);
    const t = m[1] ?? m[2] ?? m[0];
    const last = out.at(-1);
    if (!bar && last && !last.bar) last.t += t;
    else out.push({ t, bar });
  }
  return out;
}

/** A Boolean expression inside an SVG <text>, complements written with a bar as in the exam. */
export function BarText({ children }: { children: string }) {
  return (
    <>
      {barRuns(children).map((r, i, all) => (
        // Neighbouring bars keep a gap, or A'B' looks like (AB)'.
        <tspan key={i} dx={r.bar && all[i - 1]?.bar ? 3 : undefined} style={r.bar ? { textDecoration: "overline" } : undefined}>
          {r.t}
        </tspan>
      ))}
    </>
  );
}
