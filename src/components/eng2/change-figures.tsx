import { FigFrame } from "@/components/ict/figures/frame";
import { cn } from "@/lib/utils";

/* Drawings for changing sentences: subject and object changing places, and people compared by height. */

/** Active above, passive below; the object comes up front and the subject goes behind "by". */
export function VoiceSwap({ a, p, caption }: { a: [string, string, string]; p: [string, string, string]; caption?: string }) {
  const box = (text: string, main: boolean) => (
    <span lang="en" className={cn("grid min-h-11 place-items-center rounded-xl border px-1.5 py-1.5 text-center text-sm font-semibold leading-tight", main ? "border-foreground bg-foreground text-background" : "border-border bg-card", !text && "invisible")}>{text}</span>
  );
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto max-w-md">
        <div className="grid grid-cols-3 gap-2">{box(a[0], false)}{box(a[1], false)}{box(a[2], true)}</div>
        <svg viewBox="0 0 300 56" preserveAspectRatio="none" className="h-14 w-full" aria-hidden>
          <path d="M250 4C250 30 50 26 50 52" fill="none" strokeWidth={3} className="stroke-success" />
          {p[2] && <path d="M50 4C50 30 250 26 250 52" fill="none" strokeWidth={2} strokeDasharray="5 5" className="stroke-muted-foreground" />}
          <path d="M150 4V52" strokeWidth={2} strokeDasharray="5 5" className="stroke-muted-foreground" />
        </svg>
        <div className="grid grid-cols-3 gap-2">{box(p[0], true)}{box(p[1], false)}{box(p[2], false)}</div>
      </div>
    </FigFrame>
  );
}

/** Names on bars of their height, and the sentences that say the same picture. */
export function DegreeBars({ bars, lines, caption }: { bars: [name: string, height: number][]; lines: string[]; caption?: string }) {
  const top = Math.max(...bars.map((b) => b[1]));
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto max-w-md">
        <div className="flex items-end justify-center gap-3 border-b-2 border-border" aria-hidden>
          {bars.map(([name, h], i) => (
            <span key={name} className="flex w-14 flex-col items-center gap-1">
              <span className="text-xs font-semibold" lang="en">{name}</span>
              <span className={cn("w-9 rounded-t-xl", i === 0 ? "bg-success" : "bg-muted-foreground/40")} style={{ height: `${24 + (h / top) * 56}px` }} />
            </span>
          ))}
        </div>
        <ul className="mt-3 flex flex-col gap-1.5">
          {lines.map((x) => <li key={x} lang="en" className="rounded-xl border border-border bg-card px-3 py-1.5 text-center text-sm font-semibold">{x}</li>)}
        </ul>
      </div>
    </FigFrame>
  );
}
