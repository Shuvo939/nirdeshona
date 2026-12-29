import { FigFrame } from "@/components/ict/figures/frame";

/* Drawings for the special uses: a scale of two choices, a ladder of "let alone", and looks against nature. */

/** would rather A than B: the side that is liked more is the heavier one. */
export function ChoiceScale({ more, less, tags = ["would rather", "than"], caption }: { more: string; less: string; tags?: [string, string]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto max-w-md">
        <svg viewBox="0 0 320 130" className="w-full" aria-hidden>
          <path d="M160 30v82M130 112h60" fill="none" strokeWidth={4} strokeLinecap="round" className="stroke-muted-foreground" />
          <path d="M70 46L250 18" strokeWidth={4} strokeLinecap="round" className="stroke-foreground" />
          <circle cx={160} cy={32} r={6} className="fill-foreground" />
          <path d="M70 46l-32 38h64zM250 18l-32 38h64z" fill="none" strokeWidth={2} className="stroke-muted-foreground" />
          <path d="M32 84h76a38 20 0 0 1-76 0z" className="fill-success" />
          <path d="M212 56h76a38 20 0 0 1-76 0z" className="fill-muted-foreground/40" />
        </svg>
        <div className="grid grid-cols-2 gap-2 text-center">
          <p className="rounded-2xl border border-success bg-success-soft px-2 py-2"><b className="block text-sm" lang="en">{tags[0]}</b><span lang="en">{more}</span></p>
          <p className="rounded-2xl border border-border bg-card px-2 py-2"><b className="block text-sm" lang="en">{tags[1]}</b><span lang="en">{less}</span></p>
        </div>
      </div>
    </FigFrame>
  );
}

/** let alone: the first step is already too high, the next one is higher still. */
export function LetSteps({ steps, caption }: { steps: { text: string; note: string }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <ol className="mx-auto flex max-w-lg items-end gap-1.5">
        {steps.map((s, i) => (
          <li key={s.text} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
            <span className="text-sm font-semibold" lang="en">{s.text}</span>
            <span className="flex w-full items-center justify-center rounded-t-2xl border border-b-0 border-danger/40 bg-danger-soft px-1.5 text-xs" style={{ height: `${3.5 + i * 2.75}rem` }}>{s.note}</span>
          </li>
        ))}
      </ol>
      <p className="mx-auto h-1 max-w-lg rounded-full bg-foreground/60" aria-hidden />
    </FigFrame>
  );
}

/** What the eye sees and what one learns by knowing somebody: look like against like. */
export function LookInside({ looks, nature, caption }: { looks: { q: string; items: string[] }; nature: { q: string; items: string[] }; caption?: string }) {
  const side = [
    { ...looks, icon: <><path d="M6 32c14-22 48-22 62 0-14 22-48 22-62 0z" fill="none" strokeWidth={3} className="stroke-foreground" /><circle cx={37} cy={32} r={10} className="fill-success" /></> },
    { ...nature, icon: <><circle cx={37} cy={32} r={26} fill="none" strokeWidth={3} className="stroke-foreground" /><path d="M37 46c-22-14-12-28-4-26 3 1 4 4 4 4s1-3 4-4c8-2 18 12-4 26z" className="fill-success" /></> },
  ];
  return (
    <FigFrame caption={caption}>
      <ul className="grid gap-2 sm:grid-cols-2">
        {side.map((s) => (
          <li key={s.q} className="flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-border bg-card p-3 text-center">
            <svg viewBox="0 0 74 64" className="h-14 w-auto" aria-hidden>{s.icon}</svg>
            <b lang="en">{s.q}</b>
            <span className="flex flex-wrap justify-center gap-1.5">
              {s.items.map((x) => <span key={x} className="rounded-full bg-muted px-2.5 py-0.5 text-sm" lang="en">{x}</span>)}
            </span>
          </li>
        ))}
      </ul>
    </FigFrame>
  );
}
