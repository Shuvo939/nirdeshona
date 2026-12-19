import type { AnswerResponse } from "@/lib/db/schema";
import { shortDuration } from "@/lib/exam/format";
import { optionLetter, qNumber } from "@/lib/exam/labels";
import type { ViewQuestion } from "@/lib/exam/view";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

import { PdfShell } from "./pdf";

/*
 * Result PDF preset (also what "Print" prints): a score ring with the grade, the candidate and the
 * exam, four figures, how the answers split (correct / partly / wrong / skipped), results by
 * question type, then the answer sheet — each question with the outcome colour, your answer, the
 * right answer, marks, time and a short explanation. Pure markup, rendered into the print root by
 * PdfDocument; styles are .rp-* in globals.css (black on white even in dark mode).
 */

type Outcome = "correct" | "partial" | "wrong" | "skipped" | "pending";

export type ResultPdfData = {
  locale: Locale;
  L: Dict["pdf"];
  url: string;
  candidate: { name: string; username: string | null } | null;
  exam: { title: string };
  attempt: { attemptNo: number; startedAt: Date; submittedAt: Date | null; totalScore: number; maxScore: number };
  pct: number;
  gradeLabel: string;
  accuracy: number;
  timeMs: number;
  rank: { rank: number; of: number } | null;
  counts: { correct: number; wrong: number; skipped: number; partial: number; pending: number };
  questions: (ViewQuestion & { outcome: Outcome })[];
  /** Question type names (Dict["exams"]["types"]). */
  typeNames?: Record<string, string>;
};

/** Markdown → short plain text. */
function plain(md: string, max = 220) {
  const t = md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[\[(\d+)\]\]/g, "____")
    .replace(/[*_`#>|]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function answerText(q: ViewQuestion, r: AnswerResponse | null): string {
  if (!r) return "—";
  if ("optionIds" in r)
    return (
      r.optionIds
        .map((id) => {
          const i = q.options.findIndex((o) => o.id === id);
          return i < 0 ? "" : `${optionLetter(i, q.language)}. ${plain(q.options[i].text, 80)}`;
        })
        .filter(Boolean)
        .join(", ") || "—"
    );
  if ("text" in r) return plain(r.text, 160) || "—";
  if ("value" in r) return r.value || "—";
  if ("blanks" in r) return r.blanks.map((b, i) => `${qNumber(i + 1, q.language)}) ${b || "—"}`).join("  ") || "—";
  if ("pairs" in r) return Object.values(r.pairs).filter(Boolean).join(", ") || "—";
  return "—";
}

function rightText(q: ViewQuestion): string {
  const opts = q.options.map((o, i) => (o.isCorrect ? `${optionLetter(i, q.language)}. ${plain(o.text, 80)}` : "")).filter(Boolean);
  if (opts.length) return opts.join(", ");
  if (q.gapKey?.length) return q.gapKey.map((g, i) => `${qNumber(i + 1, q.language)}) ${g[0] ?? "—"}`).join("  ");
  return q.correctText ? plain(q.correctText, 160) : "—";
}

const RING = 2 * Math.PI * 42;

export function ResultPdf(d: ResultPdfData) {
  const { L, locale } = d;
  const n = (v: number) => formatNumber(v, locale);
  const c = d.counts;
  const total = Math.max(1, d.questions.length);
  const pct = Math.max(0, Math.min(100, d.pct));
  const tone = pct >= 80 ? "#1a7f37" : pct >= 50 ? "#111111" : "#b0413b";
  // Results by type: answered questions, marks earned of marks possible.
  const byType = new Map<string, { n: number; score: number; marks: number }>();
  for (const q of d.questions) {
    const t = byType.get(q.type) ?? { n: 0, score: 0, marks: 0 };
    t.n += 1;
    t.score += Math.max(0, Number(q.score ?? 0));
    t.marks += q.marks;
    byType.set(q.type, t);
  }
  const split: [Outcome, number, string][] = [
    ["correct", c.correct, L.correct],
    ["partial", c.partial, L.partial],
    ["wrong", c.wrong, L.wrong],
    ["skipped", c.skipped, L.skipped],
    ["pending", c.pending, L.pending],
  ];
  return (
    <PdfShell
      kind={L.result}
      footer={
        <>
          <span>
            {L.verify}: {d.url}
          </span>
          <span>
            {L.generated}: {formatDate(new Date(), locale, true)}
          </span>
        </>
      }
    >
      <section className="rp-hero">
        <svg viewBox="0 0 100 100" className="rp-ring" aria-hidden>
          <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e5e5" strokeWidth="9" />
          {pct > 0 && (
            <circle cx="50" cy="50" r="42" fill="none" stroke={tone} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(pct / 100) * RING} ${RING}`} transform="rotate(-90 50 50)" />
          )}
          <text x="50" y="57" textAnchor="middle" className="rp-ring-pct" fill={tone}>
            {n(Math.round(pct))}%
          </text>
        </svg>
        <div className="rp-hero-text">
          <span className="rp-grade" style={{ color: tone, borderColor: tone }}>
            {d.gradeLabel}
          </span>
          <h1>{d.exam.title}</h1>
          <p className="rp-who">
            {d.candidate ? d.candidate.name : L.guest}
            {d.candidate?.username && <span> · @{d.candidate.username}</span>}
          </p>
          <p className="rp-when">{formatDate(d.attempt.submittedAt ?? d.attempt.startedAt, locale, true)}</p>
        </div>
      </section>

      <section className="rp-stats">
        <div>
          <b>
            {n(Math.max(0, d.attempt.totalScore))}
            <small>/{n(d.attempt.maxScore)}</small>
          </b>
          <span>{L.score}</span>
        </div>
        <div>
          <b>{shortDuration(d.timeMs, locale)}</b>
          <span>{L.time}</span>
        </div>
        <div>
          <b>{d.rank ? `${n(d.rank.rank)}/${n(d.rank.of)}` : `${n(d.accuracy)}%`}</b>
          <span>{d.rank ? L.rank : L.accuracy}</span>
        </div>
        <div>
          <b>{n(d.attempt.attemptNo)}</b>
          <span>{L.attempt}</span>
        </div>
      </section>

      <section className="rp-split">
        <h2>{L.outcome}</h2>
        <div className="rp-bar">
          {split.map(([k, v]) => (v > 0 ? <span key={k} className={`rp-${k}`} style={{ width: `${(v / total) * 100}%` }} /> : null))}
        </div>
        <ul className="rp-legend">
          {split
            .filter(([k, v]) => v > 0 || k !== "pending")
            .map(([k, v, label]) => (
              <li key={k}>
                <i className={`rp-${k}`} /> {label} <b>{n(v)}</b>
              </li>
            ))}
        </ul>
      </section>

      {byType.size > 1 && (
        <section className="rp-types">
          <h2>{L.byType}</h2>
          <table>
            <tbody>
              {[...byType.entries()].map(([type, v]) => {
                const p = v.marks > 0 ? Math.round((v.score / v.marks) * 100) : 0;
                return (
                  <tr key={type}>
                    <td>{d.typeNames?.[type] ?? type}</td>
                    <td className="rp-num">
                      {n(v.n)} {L.questions}
                    </td>
                    <td className="rp-num">
                      {n(Math.round(v.score * 100) / 100)}/{n(v.marks)}
                    </td>
                    <td className="rp-meter">
                      <span style={{ width: `${p}%` }} />
                    </td>
                    <td className="rp-num">{n(p)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      <h2 className="rp-sheet-title">{L.answers}</h2>
      <ol className="rp-sheet">
        {d.questions.map((q, i) => (
          <li key={q.id} className={`rp-q rp-q-${q.outcome}`}>
            {q.parentStem && q.parentId !== d.questions[i - 1]?.parentId && <p className="rp-q-passage">{plain(q.parentStem, 900)}</p>}
            <div className="rp-q-head">
              <span className="rp-q-no">{n(i + 1)}</span>
              <p className="rp-q-stem">
                {q.partLabel ? `(${q.partLabel}) ` : ""}
                {plain(q.stem, 400)}
              </p>
              <span className="rp-q-marks">
                {q.outcome === "pending" ? "…" : n(Math.round(Number(q.score ?? 0) * 100) / 100)}/{n(q.marks)}
              </span>
            </div>
            <dl className="rp-q-answers">
              <div>
                <dt>{L.yourAnswer}</dt>
                <dd className={q.outcome === "correct" ? "rp-ok" : q.outcome === "wrong" ? "rp-bad" : ""}>{answerText(q, q.response)}</dd>
              </div>
              <div>
                <dt>{L.rightAnswer}</dt>
                <dd>{rightText(q)}</dd>
              </div>
              {q.timeSpentMs > 0 && (
                <div className="rp-q-time">
                  <dt>{L.time}</dt>
                  <dd>{shortDuration(q.timeSpentMs, locale)}</dd>
                </div>
              )}
            </dl>
            {q.explanation && (
              <p className="rp-q-expl">
                <b>{L.explanation}:</b> {plain(q.explanation, 320)}
              </p>
            )}
          </li>
        ))}
      </ol>
    </PdfShell>
  );
}
