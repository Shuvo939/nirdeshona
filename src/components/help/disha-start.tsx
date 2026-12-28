"use client";

import { Calculator, GraduationCap, Lightbulb, ListChecks, PenLine } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import type { TutorMode } from "@/lib/ict/tutor-rules";
import { DESK_TOOLS, type DeskTool } from "@/lib/study/tools";
import { ToolIcon } from "@/components/study/kit/tool-icon";
import { cn } from "@/lib/utils";

const DO = [
  ["explain", GraduationCap, "tint-blue"],
  ["solve", Calculator, "tint-violet"],
  ["test", ListChecks, "tint-green"],
  ["example", Lightbulb, "tint-amber"],
  ["fix", PenLine, "tint-rose"],
] as const;

/** An empty chat: what to do, the reader's weak chapters, a few questions. Nothing here is sent or paid for by a tap on a card. */
export function DishaStart({
  locale,
  modes,
  mode,
  weak,
  starters,
  cost,
  onMode,
  onWeak,
  onAsk,
  onTool,
}: {
  locale: Locale;
  modes: Record<TutorMode, string>;
  mode: TutorMode | null;
  weak: string[];
  /** Null while they load. */
  starters: string[] | null;
  cost?: number;
  onMode: (m: TutorMode) => void;
  onWeak: (question: string) => void;
  onAsk: (question: string) => void;
  onTool: (tool: DeskTool) => void;
}) {
  const T = dishaText(locale);
  const head = "text-xs font-semibold text-muted-foreground";
  const chip = "min-h-11 rounded-2xl border border-border bg-background px-3.5 py-2 text-left text-sm font-medium transition hover:bg-muted";
  return (
    <li className="flex flex-col gap-4" data-disha-start>
      <div>
        <p className={head}>{T.start.title}</p>
        <ul className="mt-2 grid grid-cols-2 gap-2 @lg:grid-cols-3">
          {DO.map(([m, Icon, tint], i) => (
            <li key={m} className={cn("flex", i === 0 && "col-span-2 @lg:col-span-1")}>
              <button type="button" onClick={() => onMode(m)} aria-pressed={mode === m} className={cn("flex min-h-14 w-full items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition hover:bg-muted", mode === m ? "border-foreground bg-muted" : "border-border bg-background")}>
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tint)}>
                  <Icon className="size-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug">{modes[m]}</span>
                  <span className="block text-xs leading-snug text-muted-foreground">{T.start.does[m]}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className={head}>{T.desk.title}</p>
        <ul className="mt-2 flex flex-wrap gap-2" data-disha-tools>
          {DESK_TOOLS.map((k) => (
            <li key={k}>
              <button type="button" onClick={() => onTool(k)} className={cn(chip, "flex items-center gap-2 pl-2")} data-tool={k}>
                <ToolIcon tool={k} className="size-7 rounded-lg" /> {T.desk.names[k]}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {weak.length > 0 && (
        <div>
          <p className={head}>{T.start.weak}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {weak.map((c) => (
              <button key={c} type="button" onClick={() => onWeak(T.start.weakAsk.replace("{c}", c))} className={chip}>
                {c}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className={head}>{T.start.more}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {starters
            ? starters.map((s) => (
                <button key={s} type="button" onClick={() => onAsk(s)} className={chip}>
                  {s}
                </button>
              ))
            : [36, 28, 44].map((w) => <span key={w} aria-hidden className="h-11 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" style={{ width: `${w / 4}rem` }} />)}
        </div>
      </div>
      {!!cost && <p className="text-xs text-muted-foreground">{T.start.cost.replace("{n}", formatNumber(cost, locale))}</p>}
    </li>
  );
}
