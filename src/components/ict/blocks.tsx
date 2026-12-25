import { AlertTriangle, ChevronDown, Info, Lightbulb } from "lucide-react";

import { Markdown } from "@/components/content/markdown";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import type { Block } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import { Lab, LessonCode } from "./lab";

const CALLOUT = {
  note: { icon: Info, box: "bg-primary/5 border-primary/20" },
  tip: { icon: Lightbulb, box: "bg-success-soft border-success/30" },
  warn: { icon: AlertTriangle, box: "bg-warning-soft border-warning/30" },
};

/** A lesson's blocks: text, callouts, tables, worked steps, and the labs and runnable code inside it. */
export function Blocks({ blocks, locale, L, lesson }: { blocks: Block[]; locale: Locale; L: IctLabels; lesson: string }) {
  let codeN = 0;
  return (
    <div className="flex flex-col gap-5">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "md":
            return <Markdown key={i} className="prose-nd max-w-none">{b.md}</Markdown>;
          case "note":
          case "tip":
          case "warn": {
            const C = CALLOUT[b.t];
            return (
              <aside key={i} className={cn("flex gap-3 rounded-2xl border px-4 py-3", C.box)}>
                <C.icon className="mt-0.5 size-5 shrink-0" />
                <Markdown className="prose-nd max-w-none text-[15px] [&>*:first-child]:mt-0">{b.md}</Markdown>
              </aside>
            );
          }
          case "levels":
            return (
              <div key={i} className="grid gap-2 md:grid-cols-3">
                {(
                  [
                    ["১. মূল ধারণা", b.basic, "bg-muted/60"],
                    ["২. বিস্তারিত", b.detail, "bg-muted/60"],
                    ["৩. বাস্তব প্রয়োগ", b.practice, "bg-foreground text-background [&_*]:text-background"],
                  ] as const
                ).map(([h, md, cls]) => (
                  <div key={h} className={cn("rounded-2xl p-4", cls)}>
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide opacity-70">{h}</p>
                    <Markdown className="prose-nd max-w-none text-[15px] [&>*:first-child]:mt-0">{md}</Markdown>
                  </div>
                ))}
              </div>
            );
          case "table":
            return (
              <figure key={i} className="not-prose">
                {b.caption && <figcaption className="mb-2 text-sm font-bold">{b.caption}</figcaption>}
                <div className="nd-scroll-thin overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full min-w-max text-sm">
                    <thead className="bg-muted/60">
                      <tr>
                        {b.rows[0].map((h, k) => (
                          <th key={k} className="px-3 py-2 text-left font-bold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {b.rows.slice(1).map((r, k) => (
                        <tr key={k} className="border-t border-border/70 align-top">
                          {r.map((c, j) => (
                            <td key={j} className={cn("px-3 py-2", j === 0 && "font-semibold")}>
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </figure>
            );
          case "compare":
            return (
              <div key={i} className="grid gap-2 sm:grid-cols-2">
                {[b.left, b.right].map((s, k) => (
                  <div key={k} className={cn("rounded-2xl p-4", k ? "bg-muted/60" : "bg-success-soft/70")}>
                    <p className="mb-1 font-bold">{s.title}</p>
                    <p className="text-[15px] leading-relaxed">{s.md}</p>
                  </div>
                ))}
              </div>
            );
          case "steps":
            return (
              <div key={i} className="not-prose rounded-3xl bg-card p-4 shadow-soft">
                <p className="mb-2 font-bold">{b.title}</p>
                <ol className="flex flex-col gap-1.5">
                  {b.items.map((s, k) => (
                    <li key={k}>
                      <details className="group rounded-2xl bg-muted/50" open={k === 0}>
                        <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                          <span className="grid size-6 place-items-center rounded-full bg-foreground text-xs text-background">{k + 1}</span>
                          <span className="flex-1">{s.title}</span>
                          <ChevronDown className="size-4 transition group-open:rotate-180" />
                        </summary>
                        <p className="break-words px-3 pb-3 pl-11 font-mono text-sm">{s.md}</p>
                      </details>
                    </li>
                  ))}
                </ol>
              </div>
            );
          case "lab":
            return (
              <figure key={i} className="not-prose flex flex-col gap-2">
                {b.caption && <figcaption className="px-1 text-sm font-semibold text-muted-foreground">🧪 {b.caption}</figcaption>}
                <Lab id={b.lab} props={b.props} locale={locale} L={L} lesson={lesson} />
              </figure>
            );
          case "code":
            codeN++;
            if (b.lang === "c" || b.lang === "python")
              return (
                <div key={i} className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
                  <LessonCode lang={b.lang} code={b.code} input={b.input} caption={b.caption} locale={locale} L={L} lesson={lesson} storageKey={`nd.ict.${lesson}.${codeN}`} />
                </div>
              );
            return <Lab key={i} id={b.lang} props={{ sql: b.code }} locale={locale} L={L} lesson={lesson} />;
        }
      })}
    </div>
  );
}
