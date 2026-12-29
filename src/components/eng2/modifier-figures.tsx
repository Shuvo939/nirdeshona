import { FigFrame } from "@/components/ict/figures/frame";

/* One word in the middle, what stands before it at the left and what stands after it at the right, each with its name. */
type Item = [text: string, name: string];
export function ModSlots({ before = [], head, after = [], caption }: { before?: Item[]; head: Item; after?: Item[]; caption?: string }) {
  const card = ([text, name]: Item, main = false) => (
    <li key={text} className={main ? "rounded-2xl bg-foreground px-3 py-2 text-center text-background" : "rounded-2xl border border-border bg-card px-2.5 py-1.5 text-center"}>
      <b lang="en" className="block leading-snug">{text}</b>
      <span className={main ? "text-xs text-background/75" : "text-xs text-muted-foreground"}>{name}</span>
    </li>
  );
  const arrow = (d: string) => <svg viewBox="0 0 24 40" className="h-9 w-5 shrink-0 text-success" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" /></svg>;
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto flex max-w-xl items-center justify-center gap-1.5 max-sm:flex-col">
        {before.length > 0 && <><ul className="flex flex-wrap justify-center gap-1.5">{before.map((x) => card(x))}</ul><span className="max-sm:rotate-90">{arrow("M3 20H20M14 13L21 20L14 27")}</span></>}
        <ul>{card(head, true)}</ul>
        {after.length > 0 && <><span className="max-sm:rotate-90">{arrow("M21 20H4M10 13L3 20L10 27")}</span><ul className="flex flex-wrap justify-center gap-1.5">{after.map((x) => card(x))}</ul></>}
      </div>
    </FigFrame>
  );
}
