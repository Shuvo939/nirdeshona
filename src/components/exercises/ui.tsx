import { cn } from "@/lib/utils";

export type Tone = "idle" | "selected" | "right" | "wrong" | "missed";

/** Shared look for options, chips and inputs in every block. */
export function toneClass(t: Tone): string {
  return {
    idle: "border-border bg-card hover:border-primary/50",
    selected: "border-primary bg-secondary ring-2 ring-primary/15",
    right: "border-success bg-success-soft",
    wrong: "border-danger bg-danger-soft",
    missed: "border-success border-dashed bg-card",
  }[t];
}

export function toneFor(opts: { selected: boolean; mark: boolean | undefined; solution: boolean; isAnswer?: boolean }): Tone {
  if (opts.mark === true) return "right";
  if (opts.mark === false) return "wrong";
  if (opts.solution && opts.isAnswer) return "missed";
  return opts.selected ? "selected" : "idle";
}

export const inputBase =
  "rounded-xl border-2 bg-background px-3 py-2 text-[0.97rem] outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-100";

export function SolutionChip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-lg border border-dashed border-success bg-success-soft px-2 py-0.5 text-sm font-semibold text-success", className)}>{children}</span>;
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export const LETTERS = { bn: ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"], en: ["A", "B", "C", "D", "E", "F", "G", "H"] };

/** Text with line breaks kept (author content is plain text, never HTML). */
export function Plain({ text, className }: { text: string; className?: string }) {
  return <span className={cn("whitespace-pre-line", className)}>{text}</span>;
}
