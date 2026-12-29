import { FigFrame } from "@/components/ict/figures/frame";

/** A word between its two families: the opposite at one side, the same at the other. */
export function WordPair({ word, bn, same, opposite, caption }: { word: string; bn: string; same: string[]; opposite: string[]; caption?: string }) {
  const side = (name: string, words: string[], cls: string) => (
    <div className={`flex flex-1 flex-col items-center gap-1.5 rounded-2xl border px-3 py-3 ${cls}`}>
      <span className="text-xs font-semibold text-muted-foreground">{name}</span>
      {words.map((w) => <b key={w} lang="en" className="leading-snug">{w}</b>)}
    </div>
  );
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto flex max-w-lg items-stretch gap-2 max-sm:flex-col">
        {side("উল্টো (antonym)", opposite, "border-danger/30 bg-danger-soft")}
        <div className="grid shrink-0 place-content-center rounded-2xl bg-foreground px-5 py-3 text-center text-background">
          <b lang="en" className="text-xl">{word}</b>
          <span className="text-xs text-background/75">{bn}</span>
        </div>
        {side("একই অর্থ (synonym)", same, "border-success/30 bg-success-soft")}
      </div>
    </FigFrame>
  );
}

/** Pieces put before or after a word: un + happy = unhappy. */
export function WordBlocks({ rows, caption }: { rows: { a: string; b: string; to: string; bn: string }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <ul className="mx-auto flex max-w-md flex-col gap-2">
        {rows.map((r) => (
          <li key={r.to} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-border bg-card px-3 py-2" lang="en">
            <b className="rounded-lg bg-danger-soft px-2 py-0.5 text-danger">{r.a}</b>
            <span aria-hidden className="text-muted-foreground">+</span>
            <b className="rounded-lg bg-muted px-2 py-0.5">{r.b}</b>
            <span aria-hidden className="text-muted-foreground">→</span>
            <b>{r.to}</b>
            <span className="ml-auto text-sm text-muted-foreground" lang="bn">{r.bn}</span>
          </li>
        ))}
      </ul>
    </FigFrame>
  );
}
