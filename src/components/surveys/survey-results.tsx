import { Star } from "@/components/icons";

import type { QuestionResult, SurveyQuestion } from "@/lib/surveys/rules";
import { RATING_MAX } from "@/lib/surveys/rules";
import { cn } from "@/lib/utils";

export type ResultLabels = { resultsTitle: string; resultsNote: string; average: string; textHidden: string };

const num = (n: number, lang: "bn" | "en") => n.toLocaleString(lang === "bn" ? "bn-BD" : "en-US");

function Bar({ label, n, of, lang, top }: { label: string; n: number; of: number; lang: "bn" | "en"; top: boolean }) {
  const pct = of ? Math.round((n / of) * 100) : 0;
  return (
    <li>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className={cn("min-w-0", top && "font-semibold")}>{label}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">
          {num(pct, lang)}% · {num(n, lang)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", top ? "bg-foreground" : "bg-foreground/35")} style={{ width: `${pct}%` }} />
      </div>
    </li>
  );
}

/** Choice and rating totals (text answers stay private). Used on the public page and in the admin console. */
export function SurveyResults({ questions, results, total, lang, labels, texts }: { questions: SurveyQuestion[]; results: QuestionResult[]; total: number; lang: "bn" | "en"; labels: ResultLabels; texts?: Record<string, { v: string; at: Date | string }[]> }) {
  const say = (x: { bn: string; en: string }) => (lang === "en" && x.en ? x.en : x.bn);
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        {labels.resultsNote}: <span className="font-semibold text-foreground tabular-nums">{num(total, lang)}</span>
      </p>
      {questions.map((q, i) => {
        const r = results.find((x) => x.id === q.id);
        if (!r) return null;
        if (!("counts" in r)) {
          const list = texts?.[q.id];
          return (
            <section key={q.id}>
              <h3 className="mb-2 font-semibold">
                {num(i + 1, lang)}. {say(q)} <span className="text-sm font-normal text-muted-foreground">({num(r.answered, lang)})</span>
              </h3>
              {list ? (
                list.length ? (
                  <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
                    {list.map((t, k) => (
                      <li key={k} className="whitespace-pre-wrap rounded-2xl bg-muted/60 px-4 py-2.5 text-sm">
                        {t.v}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">—</p>
                )
              ) : (
                <p className="text-sm text-muted-foreground">{labels.textHidden}</p>
              )}
            </section>
          );
        }
        const counts = r.counts;
        const opts =
          r.kind === "rating"
            ? Array.from({ length: RATING_MAX }, (_, k) => ({ id: String(RATING_MAX - k), label: `${num(RATING_MAX - k, lang)} ★` }))
            : q.options.map((o) => ({ id: o.id, label: say(o) }));
        const max = Math.max(0, ...opts.map((o) => counts[o.id] ?? 0));
        const of = r.kind === "multi" ? r.answered : opts.reduce((a, o) => a + (counts[o.id] ?? 0), 0);
        return (
          <section key={q.id}>
            <h3 className="mb-3 font-semibold">
              {num(i + 1, lang)}. {say(q)}
            </h3>
            {r.kind === "rating" && r.average != null && (
              <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm">
                <Star className="size-4 fill-current text-warning" /> {labels.average}: <span className="font-semibold tabular-nums">{num(r.average, lang)}</span> / {num(RATING_MAX, lang)}
              </p>
            )}
            <ul className="flex flex-col gap-3">
              {opts.map((o) => (
                <Bar key={o.id} label={o.label} n={counts[o.id] ?? 0} of={of} lang={lang} top={max > 0 && (counts[o.id] ?? 0) === max} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
