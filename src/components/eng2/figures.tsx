import { FigFrame } from "@/components/ict/figures/frame";
import { cn } from "@/lib/utils";

/*
 * The English course's drawings, all made from what a lesson passes in: a timeline of tenses, a sentence
 * taken apart, and a ladder of questions that ends in the right form.
 */
export type LineMark = { at: number; to?: number; label: string; kind?: "dot" | "bar" | "repeat"; tone?: "main" | "soft" };

/** Past on the left, now in the middle, future on the right. `at` and `to` run from 0 to 100; now is 60. */
export function TenseLine({ marks, caption, rows }: { marks?: LineMark[]; rows?: { name: string; marks: LineMark[] }[]; caption?: string }) {
  const all = rows ?? [{ name: "", marks: marks ?? [] }];
  const W = 360;
  const x = (n: number) => 14 + (n / 100) * (W - 28);
  const H = 62;
  return (
    <FigFrame caption={caption}>
      <svg viewBox={`0 0 ${W} ${all.length * H + 26}`} className="mx-auto w-full max-w-xl" role="img" aria-label={caption ?? "সময়রেখা"}>
        <line x1={x(60)} x2={x(60)} y1={4} y2={all.length * H + 4} strokeDasharray="4 4" className="stroke-accent" strokeWidth={1.5} />
        {all.map((r, k) => {
          const y = k * H + 42;
          return (
            <g key={k}>
              {r.name && <text x={x(0)} y={y - 26} className="fill-muted-foreground text-[11px] font-semibold">{r.name}</text>}
              <line x1={x(0)} x2={x(100)} y1={y} y2={y} className="stroke-border" strokeWidth={2} />
              {r.marks.map((m, i) => {
                const main = m.tone !== "soft";
                const mid = m.to === undefined ? x(m.at) : (x(m.at) + x(m.to)) / 2;
                return (
                  <g key={i}>
                    {m.kind === "repeat" ? (
                      Array.from({ length: 7 }, (_, j) => <circle key={j} cx={x(m.at + ((m.to ?? 100) - m.at) * (j / 6))} cy={y} r={4} className={main ? "fill-success" : "fill-muted-foreground"} />)
                    ) : m.kind === "bar" ? (
                      <rect x={x(m.at)} y={y - 5} width={x(m.to ?? m.at) - x(m.at)} height={10} rx={5} className={main ? "fill-success" : "fill-muted-foreground"} />
                    ) : (
                      <circle cx={x(m.at)} cy={y} r={6} className={main ? "fill-success" : "fill-muted-foreground"} />
                    )}
                    <text x={Math.min(Math.max(mid, 40), W - 40)} y={y - 11 - (i % 2 ? 0 : 0)} textAnchor="middle" className="fill-foreground text-[12px] font-semibold">
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
        <text x={x(4)} y={all.length * H + 20} className="fill-muted-foreground text-[11px]">অতীত</text>
        <text x={x(60)} y={all.length * H + 20} textAnchor="middle" className="fill-accent text-[11px] font-bold">এখন</text>
        <text x={x(96)} y={all.length * H + 20} textAnchor="end" className="fill-muted-foreground text-[11px]">ভবিষ্যৎ</text>
      </svg>
    </FigFrame>
  );
}

/** A sentence in its parts; the part that decides the answer is dark. */
export function SentenceParts({ parts, caption }: { parts: { text: string; role: string; on?: boolean }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <ul className="flex flex-wrap items-stretch justify-center gap-1.5">
        {parts.map((p, i) => (
          <li key={i} className={cn("flex min-w-12 flex-col items-center justify-between rounded-xl border px-2.5 py-1.5 text-center", p.on ? "border-foreground bg-foreground text-background" : "border-border bg-card")}>
            <span className="font-semibold">{p.text}</span>
            <span className={cn("text-xs", p.on ? "text-background/75" : "text-muted-foreground")}>{p.role}</span>
          </li>
        ))}
      </ul>
    </FigFrame>
  );
}

/** Questions asked from the top; the first "yes" gives the form, "no" goes one down. */
export function FormLadder({ steps, last, caption }: { steps: { ask: string; then: string; eg?: string }[]; last?: string; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <ol className="mx-auto flex max-w-xl flex-col">
        {steps.map((s, i) => (
          <li key={i} className="flex flex-col">
            <div className="grid items-stretch gap-1.5 sm:grid-cols-[1fr_auto_1fr]">
              <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-3 py-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-xs font-bold text-background">{(i + 1).toLocaleString("bn-BD")}</span>
                <span className="text-sm font-semibold leading-snug">{s.ask}</span>
              </div>
              <span className="flex items-center justify-center text-xs font-bold text-success max-sm:hidden">হ্যাঁ →</span>
              <div className="rounded-2xl bg-success-soft px-3 py-2 text-sm max-sm:ml-8">
                <b className="text-success">{s.then}</b>
                {s.eg && <span className="block text-[13px] text-foreground">{s.eg}</span>}
              </div>
            </div>
            {(i < steps.length - 1 || last) && <span className="py-1 pl-4 text-xs font-bold text-muted-foreground">না ↓</span>}
          </li>
        ))}
        {last && <li className="rounded-2xl bg-muted px-3 py-2 text-sm font-semibold">{last}</li>}
      </ol>
    </FigFrame>
  );
}

/**
 * Lines one under another with what each is: `page` draws them as a written page (a letter, an e-mail, a report),
 * otherwise each line grows out of the one above it. For three lines or more, or long ones: `let-steps` stands them side by side.
 */
export function PageSheet({ lines, page, caption }: { lines: { text: string; note: string }[]; page?: boolean; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <ol className={`mx-auto flex max-w-xl flex-col ${page ? "rounded-2xl border border-border bg-card py-2" : "gap-1.5"}`}>
        {lines.map((l, i) => (
          <li key={i} className={page ? "grid gap-x-4 px-4 py-1.5 sm:grid-cols-[1fr_12rem]" : "flex flex-col"}>
            {page ? (
              <>
                <span className="border-l-2 border-accent/40 pl-3 text-[15px] font-medium leading-snug">{l.text}</span>
                <span className="pl-3.5 text-[13px] leading-snug text-muted-foreground sm:pl-0">{l.note}</span>
              </>
            ) : (
              <>
                {i > 0 && <span className="pb-1.5 pl-4 text-xs font-bold text-muted-foreground">↓</span>}
                <span className={`rounded-2xl px-3.5 py-2.5 ${i === lines.length - 1 ? "bg-success-soft" : "border border-border bg-card"}`}>
                  <span className="block text-[15px] font-semibold leading-snug">{l.text}</span>
                  <span className="block text-[13px] leading-snug text-muted-foreground">{l.note}</span>
                </span>
              </>
            )}
          </li>
        ))}
      </ol>
    </FigFrame>
  );
}
