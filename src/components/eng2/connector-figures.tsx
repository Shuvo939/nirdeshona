import { FigFrame } from "@/components/ict/figures/frame";

/* Connectors as road signs: which way the next sentence goes. */
const WAYS = {
  on: "M8 24H38M30 15L39 24L30 33",
  back: "M34 36V20a9 9 0 0 0-18 0v14M9 27l7 8l7-8",
  down: "M24 8V38M15 30L24 39L33 30",
  branch: "M8 24H20M20 24L36 12M20 24L36 36M28 11h9v8M28 37h9v-8",
  stop: "M10 12v24M38 12v24M16 24h16",
};
export function RoadSigns({ signs, caption }: { signs: { way: keyof typeof WAYS; name: string; words: string }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <ul className="mx-auto grid max-w-lg gap-2 sm:grid-cols-2">
        {signs.map((s) => (
          <li key={s.name} className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-foreground text-background">
              <svg viewBox="0 0 48 48" className="size-7" aria-hidden><path d={WAYS[s.way]} fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <span className="min-w-0">
              <b className="block leading-snug">{s.name}</b>
              <span className="text-sm text-muted-foreground" lang="en">{s.words}</span>
            </span>
          </li>
        ))}
      </ul>
    </FigFrame>
  );
}
