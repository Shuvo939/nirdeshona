import { FigFrame } from "@/components/ict/figures/frame";

/* A short sentence with arcs from its pronouns back to their nouns: whole when clear, broken when it could be either. */
type Arc = [from: number, to: number, unsure?: 1];
export function RefArcs({ rows, caption }: { rows: { words: string[]; arcs: Arc[]; say: string }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto flex max-w-md flex-col gap-4">
        {rows.map((r) => {
          const wide = r.words.map((w) => w.length * 8.6 + 10);
          const at = wide.map((w, i) => wide.slice(0, i).reduce((a, b) => a + b, 0) + w / 2);
          const total = wide.reduce((a, b) => a + b, 0);
          const box = Math.max(330, total + 4);
          const x0 = (box - total) / 2;
          return (
            <div key={r.words.join(" ")}>
              <svg viewBox={`0 0 ${box} 78`} className="w-full" role="img" aria-label={`${r.words.join(" ")}. ${r.say}`}>
                {r.words.map((w, i) => {
                  const main = r.arcs.some((a) => a[0] === i);
                  return <text key={i} x={x0 + at[i]} y={68} textAnchor="middle" fontSize={16} fontWeight={main || r.arcs.some((a) => a[1] === i) ? 700 : 400} className={main ? "fill-accent" : "fill-current"}>{w}</text>;
                })}
                {r.arcs.map(([f, t, q]) => {
                  const a = x0 + at[f];
                  const b = x0 + at[t];
                  const up = Math.max(4, 46 - Math.abs(a - b) * 0.28);
                  return (
                    <g key={`${f}-${t}`} className={q ? "text-danger" : "text-success"}>
                      <path d={`M${a} 50C${a} ${up} ${b} ${up} ${b} 47`} fill="none" stroke="currentColor" strokeWidth={2.5} strokeDasharray={q ? "5 5" : undefined} />
                      <path d={`M${b - 5} 42L${b} 50L${b + 5} 42`} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
                    </g>
                  );
                })}
              </svg>
              <p className="text-center text-sm font-semibold text-muted-foreground">{r.say}</p>
            </div>
          );
        })}
      </div>
    </FigFrame>
  );
}
