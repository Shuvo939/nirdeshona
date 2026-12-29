import { FigFrame } from "@/components/ict/figures/frame";
import { cn } from "@/lib/utils";

/* Drawings for articles: which one of the things is meant, and what the ear hears first. */
export type DotKind = "one" | "known" | "all" | "only";
const COLS = 4;

/** Dots stand for things of one kind: any one of them, the one we know, all of them, or the only one there is. */
export function ArticleDots({ panels, caption }: { panels: { kind: DotKind; art: string; text: string; note: string }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <ul className={cn("grid grid-cols-2 gap-2", panels.length > 2 && "sm:grid-cols-4")}>
        {panels.map((p) => (
          <li key={p.text} className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-2 py-3 text-center">
            <svg viewBox="0 0 88 66" className="h-16 w-auto" aria-hidden>
              {p.kind === "only" ? (
                <circle cx={44} cy={33} r={13} className="fill-success" />
              ) : (
                Array.from({ length: 12 }, (_, i) => {
                  const cx = 11 + (i % COLS) * 22;
                  const cy = 11 + Math.floor(i / COLS) * 22;
                  const mine = i === 6;
                  return (
                    <g key={i}>
                      <circle cx={cx} cy={cy} r={7} className={p.kind === "all" || (mine && p.kind === "known") ? "fill-success" : "fill-muted-foreground/30"} />
                      {mine && p.kind === "known" && <circle cx={cx} cy={cy} r={10.5} fill="none" strokeWidth={2} className="stroke-foreground" />}
                      {mine && p.kind === "one" && <circle cx={cx} cy={cy} r={9} strokeWidth={2} strokeDasharray="3 3" className="fill-success/40 stroke-success" />}
                    </g>
                  );
                })
              )}
            </svg>
            <span className="rounded-full bg-foreground px-2.5 py-0.5 text-sm font-bold text-background">{p.art}</span>
            <span className="font-semibold" lang="en">{p.text}</span>
            <span className="text-xs text-muted-foreground">{p.note}</span>
          </li>
        ))}
      </ul>
    </FigFrame>
  );
}

/** Words with the sound they start with, sorted to a or an. */
export function SoundRow({ words, caption }: { words: { w: string; sound: string; art: "a" | "an" }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <div className="grid grid-cols-2 gap-3">
        {(["a", "an"] as const).map((art) => (
          <div key={art} className="min-w-0 rounded-2xl border border-border bg-card p-2.5">
            <p className="mb-2 text-center text-lg font-bold">{art}</p>
            <ul className="flex flex-col gap-1.5">
              {words.filter((x) => x.art === art).map((x) => (
                <li key={x.w} className="flex flex-wrap items-baseline justify-between gap-x-2 rounded-xl bg-muted/60 px-2.5 py-1.5">
                  <span className="font-semibold" lang="en">{x.w}</span>
                  <span className="text-xs text-muted-foreground">{x.sound}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </FigFrame>
  );
}
