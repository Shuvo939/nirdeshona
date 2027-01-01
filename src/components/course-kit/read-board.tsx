"use client";

import type { ReactNode } from "react";

import { CircleCheck, CircleHelp, CircleX } from "@/components/icons";
import { COPY_MOST, type ReadPaper, type ReadResult, type ReadTask } from "@/lib/course-kit/read-set";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const T = {
  bn: {
    passage: "Passage", a: "A. সঠিক উত্তর বাছো", b: "B. নিজের ভাষায় উত্তর লেখো", box: "ঘর {n}", here: "উত্তর লেখো", phrase: "ছোট phrase, পুরো sentence নয়", marks: "{n} নম্বর",
    model: "নমুনা উত্তর", wrote: "তোমার উত্তর", none: "ফাঁকা ছিল", ideas: "মূল কথা {a}/{b}", copy: `Passage থেকে ${formatNumber(COPY_MOST + 1, "bn")} শব্দের বেশি একটানা টোকা, তাই অর্ধেকের বেশি নয়`, right: "সঠিক",
    note: "লেখা উত্তরের নম্বর মূল কথা খুঁজে ধরা, শব্দ অন্য হলে কম দেখাতে পারে। নমুনার সঙ্গে মিলিয়ে নিজে ঠিক করে নিতে পারো।",
  },
  en: {
    passage: "Passage", a: "A. Choose the correct answer", b: "B. Answer in your own words", box: "Box {n}", here: "Write your answer", phrase: "A short phrase, not a sentence", marks: "{n} marks",
    model: "Sample answer", wrote: "Your answer", none: "Left empty", ideas: "Key ideas {a}/{b}", copy: `More than ${COPY_MOST} words in a row are from the passage, so no more than half`, right: "Right",
    note: "Written answers are marked by the key ideas found in them; other words for the same idea may be missed. Compare with the sample and correct the marks yourself.",
  },
};
const letter = (i: number) => String.fromCharCode(97 + i);
const field = "block w-full rounded-xl border border-border bg-background px-3 text-[16px] outline-none focus:border-foreground/50 read-only:bg-muted/40";

type Props = { paper: ReadPaper; given: string[]; onGiven?: (given: string[]) => void; locale: Locale };

export function ReadPassage({ paper, locale }: { paper: ReadPaper; locale: Locale }) {
  return (
    <section aria-label={T[locale].passage} lang="en" className="flex flex-col gap-3 rounded-2xl border border-border px-4 py-4 text-[17px] leading-relaxed">
      {paper.passage.map((p) => <p key={p} className="whitespace-pre-line">{p}</p>)}
    </section>
  );
}

/** A question on a passage, as it is printed, with room for the answers. Without `onGiven` it can only be read. */
export function ReadFields({ paper, given, onGiven, locale }: Props) {
  const t = T[locale];
  const n = (x: number) => formatNumber(x, locale);
  const set = (i: number, v: string) => onGiven?.(paper.tasks.map((_, k) => (k === i ? v : (given[k] ?? ""))));
  const picks = paper.tasks.filter((x) => x.options).length;
  const input = (i: number, label: string, cls = "") => (
    <input lang="en" value={given[i] ?? ""} readOnly={!onGiven} maxLength={160} aria-label={label} onChange={(e) => set(i, e.target.value)} placeholder={t.here} autoCorrect="off" spellCheck={false} className={cn(field, "h-11", cls)} />
  );
  const written = paper.tasks.slice(picks);
  return (
    <div className="flex flex-col gap-5">
      <ReadPassage paper={paper} locale={locale} />
      {paper.ask && <p lang="en" className="text-[17px] font-semibold leading-relaxed">{paper.ask}</p>}
      {picks > 0 && (
        <section>
          <h3 className="mb-2 font-bold">{t.a}</h3>
          <ol className="flex flex-col gap-5">{paper.tasks.slice(0, picks).map((x, i) => <li key={x.q}><Pick x={x} i={i} value={given[i] ?? ""} onPick={onGiven && ((v) => set(i, v))} /></li>)}</ol>
        </section>
      )}
      {paper.form === "questions" && (
        <section>
          <h3 className="mb-2 font-bold">{t.b}</h3>
          <ol className="flex flex-col gap-4">
            {written.map((x, k) => (
              <li key={x.q}>
                <label className="block">
                  <span lang="en" className="font-semibold leading-relaxed">({letter(k)}) {x.q}</span>
                  <textarea lang="en" rows={3} value={given[picks + k] ?? ""} readOnly={!onGiven} maxLength={580} onChange={(e) => set(picks + k, e.target.value)} placeholder={t.here} autoCorrect="off" spellCheck={false} className={cn(field, "mt-1.5 resize-y py-2 leading-relaxed")} />
                </label>
              </li>
            ))}
          </ol>
        </section>
      )}
      {paper.form === "flow" && (
        <ol className="mx-auto flex w-full max-w-xl flex-col">
          {[paper.given ?? "", ...written].map((x, k) => (
            <li key={k} className="flex flex-col items-center">
              {k > 0 && <span aria-hidden className="h-5 w-0.5 bg-foreground/50" />}
              <div className={cn("w-full rounded-2xl border-2 px-3 py-2.5", k ? "border-border bg-card" : "border-foreground bg-muted/50")}>
                <span className="text-sm font-bold text-muted-foreground">{n(k + 1)}</span>
                {k ? <div className="mt-1">{input(picks + k - 1, t.box.replace("{n}", n(k + 1)))}</div> : <p lang="en" className="font-semibold">{x as string}</p>}
              </div>
            </li>
          ))}
          {onGiven && <li className="mt-2 text-center text-sm text-muted-foreground">{t.phrase}</li>}
        </ol>
      )}
      {paper.form === "table" && paper.head && (
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table lang="en" className="w-full min-w-[34rem] text-[15px]">
            <thead className="bg-muted"><tr>{paper.head.map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {paper.rows?.map((r, a) => (
                <tr key={a}>
                  {r.map((c, b) => {
                    const gap = /^\{(\d+)\}$/.exec(c);
                    return <td key={b} className="px-3 py-2 align-top">{gap ? <div className="flex items-center gap-1.5"><b className="text-sm text-muted-foreground">({romans[Number(gap[1]) - 1]})</b>{input(picks + Number(gap[1]) - 1, `${paper.head![b]} (${romans[Number(gap[1]) - 1]})`, "min-w-28")}</div> : c}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
const romans = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];

function Pick({ x, i, value, onPick }: { x: ReadTask; i: number; value: string; onPick?: (v: string) => void }) {
  return (
    <fieldset lang="en" disabled={!onPick}>
      <legend className="mb-2 font-semibold leading-relaxed">({letter(i)}) {x.q}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {x.options!.map((o, k) => {
          const on = value === letter(k);
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => onPick?.(on ? "" : letter(k))} className={cn("flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[16px] transition active:scale-[0.98]", on ? "border-foreground bg-muted font-semibold ring-1 ring-foreground" : "border-border bg-background")}>
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold", on ? "bg-foreground text-background" : "bg-muted")}>{romans[k]}</span>
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Marked: each answer beside its sample, and why. */
export function ReadExplained({ paper, res, locale }: { paper: ReadPaper; res: ReadResult; locale: Locale }) {
  const t = T[locale];
  const n = (x: number) => formatNumber(x, locale);
  const picks = paper.tasks.filter((x) => x.options).length;
  const name = (i: number): ReactNode => (i < picks || paper.form === "questions" ? <>({letter(i < picks ? i : i - picks)}) {paper.tasks[i].q}</> : paper.form === "flow" ? t.box.replace("{n}", n(i - picks + 2)) : <>({romans[i - picks]}) {paper.tasks[i].q}</>);
  return (
    <section>
      <ol className="overflow-hidden rounded-3xl bg-card shadow-soft">
        {res.tasks.map((x, i) => (
          <li key={i} className="flex gap-3 border-b border-border px-4 py-4 last:border-b-0">
            {x.right ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" /> : x.got ? <CircleHelp className="mt-0.5 size-5 shrink-0 text-muted-foreground" /> : <CircleX className="mt-0.5 size-5 shrink-0 text-danger" />}
            <div className="min-w-0 flex-1 text-[15px] leading-relaxed">
              <p className="flex gap-3"><b lang="en" className="min-w-0 flex-1 text-[16px]">{name(i)}</b><span className="shrink-0 font-bold tabular-nums">{n(x.got)}/{n(x.marks)}</span></p>
              {i < picks ? (
                !x.right && <p lang="en" className="text-danger">{x.given ? `${t.wrote}: ${paper.tasks[i].options![x.given.charCodeAt(0) - 97]}` : t.none}</p>
              ) : (
                <p className={cn(!x.given && "text-danger")}>{x.given ? <><span className="text-muted-foreground">{t.wrote}: </span><span lang="en">{x.given}</span></> : t.none}</p>
              )}
              <p><span className="text-muted-foreground">{i < picks ? t.right : t.model}: </span><b lang="en" className="font-semibold">{x.model}</b></p>
              {x.given && x.ideas && !x.right && <p className="text-sm text-muted-foreground">{t.ideas.replace("{a}", n(x.ideas[0])).replace("{b}", n(x.ideas[1]))}</p>}
              {x.copy && <p className="text-sm text-danger">{t.copy}</p>}
              {x.why && <p className="mt-1 border-l-2 border-border pl-2.5">{x.why}</p>}
            </div>
          </li>
        ))}
      </ol>
      {res.tasks.length > picks && <p className="mt-3 px-1 text-sm text-muted-foreground">{t.note}</p>}
    </section>
  );
}

/** A passage question on paper: nothing to press, lines to write on. */
export function ReadPrint({ paper }: { paper: ReadPaper }) {
  const picks = paper.tasks.filter((x) => x.options).length;
  const line = <span className="mt-6 block border-b border-foreground" />;
  return (
    <div lang="en" className="flex flex-col gap-3 text-[16px] leading-relaxed">
      {paper.passage.map((p) => <p key={p} className="whitespace-pre-line">{p}</p>)}
      {paper.ask && <p className="font-semibold">{paper.ask}</p>}
      {picks > 0 && <ol>{paper.tasks.slice(0, picks).map((x, i) => <li key={x.q} className="mb-1.5"><p>({letter(i)}) {x.q}</p><p className="pl-6">{x.options!.map((o, k) => <span key={o} className="mr-5 inline-block">({romans[k]}) {o}</span>)}</p></li>)}</ol>}
      {paper.form === "questions" && <ol>{paper.tasks.slice(picks).map((x, i) => <li key={x.q} className="mb-3">({letter(i)}) {x.q}{line}{line}</li>)}</ol>}
      {paper.form === "flow" && <ol className="flex flex-wrap items-stretch gap-2">{["", ...paper.tasks.slice(picks)].map((_, k) => <li key={k} className="min-h-16 w-[30%] border border-foreground px-2 py-1"><b>{k + 1}.</b> {k ? "" : paper.given}</li>)}</ol>}
      {paper.form === "table" && <table className="w-full border border-foreground"><thead><tr>{paper.head!.map((h) => <th key={h} className="border border-foreground px-2 py-1 text-left">{h}</th>)}</tr></thead><tbody>{paper.rows!.map((r, a) => <tr key={a}>{r.map((c, b) => <td key={b} className="h-9 border border-foreground px-2 py-1">{c.replace(/^\{(\d+)\}$/, (_, d) => `(${romans[Number(d) - 1]})`)}</td>)}</tr>)}</tbody></table>}
    </div>
  );
}
