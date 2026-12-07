import type { AnswerResponse } from "@/lib/db/schema";
import { shortDuration } from "@/lib/exam/format";
import type { ViewQuestion } from "@/lib/exam/view";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

import { PdfShell } from "./pdf";

/*
 * Result PDF preset: candidate, exam, score summary and a question-by-question table
 * (your answer, the correct answer, marks). Pure markup — rendered into the print root by PdfButton.
 */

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
  questions: (ViewQuestion & { outcome: "correct" | "partial" | "wrong" | "skipped" | "pending" })[];
};

/** Markdown → short plain text for the table. */
function plain(md: string, max = 180) {
  const t = md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>|]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function answerText(q: ViewQuestion, r: AnswerResponse | null): string {
  if (!r) return "—";
  if ("optionIds" in r) return r.optionIds.map((id) => q.options.find((o) => o.id === id)?.text ?? "").filter(Boolean).join(", ") || "—";
  if ("text" in r) return plain(r.text, 140) || "—";
  if ("value" in r) return r.value || "—";
  if ("blanks" in r) return r.blanks.filter(Boolean).join(" / ") || "—";
  if ("pairs" in r) return Object.values(r.pairs).filter(Boolean).join(", ") || "—";
  return "—";
}

function rightText(q: ViewQuestion): string {
  const opts = q.options.filter((o) => o.isCorrect).map((o) => o.text);
  if (opts.length) return opts.join(", ");
  return q.correctText ? plain(q.correctText, 140) : "—";
}

export function ResultPdf(d: ResultPdfData) {
  const { L, locale } = d;
  const n = (v: number) => formatNumber(v, locale);
  const mark = (o: string) => (o === "correct" ? "pdf-ok" : o === "wrong" ? "pdf-bad" : "");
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
      <h1>{d.exam.title}</h1>
      <div className="pdf-box">
        <dl className="pdf-kv">
          <dt>{L.candidate}</dt>
          <dd>{d.candidate ? d.candidate.name : L.guest}</dd>
          {d.candidate?.username && (
            <>
              <dt>{L.username}</dt>
              <dd>@{d.candidate.username}</dd>
            </>
          )}
          <dt>{L.date}</dt>
          <dd>{formatDate(d.attempt.submittedAt ?? d.attempt.startedAt, locale, true)}</dd>
          <dt>{L.attempt}</dt>
          <dd>{n(d.attempt.attemptNo)}</dd>
        </dl>
      </div>
      <div className="pdf-box pdf-grid">
        <div className="pdf-stat">
          <b>
            {n(Math.max(0, d.attempt.totalScore))}/{n(d.attempt.maxScore)}
          </b>
          <span>{L.score}</span>
        </div>
        <div className="pdf-stat">
          <b>{n(d.pct)}%</b>
          <span>{d.gradeLabel}</span>
        </div>
        <div className="pdf-stat">
          <b>{shortDuration(d.timeMs, locale)}</b>
          <span>{L.time}</span>
        </div>
        <div className="pdf-stat">
          <b>{d.rank ? `${n(d.rank.rank)}/${n(d.rank.of)}` : `${n(d.accuracy)}%`}</b>
          <span>{d.rank ? L.rank : L.accuracy}</span>
        </div>
      </div>
      <p className="pdf-meta">
        {L.correct} {n(d.counts.correct)} · {L.wrong} {n(d.counts.wrong)} · {L.partial} {n(d.counts.partial)} · {L.skipped} {n(d.counts.skipped)}
        {d.counts.pending > 0 && ` · ${L.pending} ${n(d.counts.pending)}`}
      </p>
      <table className="pdf-table">
        <thead>
          <tr>
            <th style={{ width: "2.2em" }}>{L.no}</th>
            <th>{L.question}</th>
            <th style={{ width: "22%" }}>{L.yourAnswer}</th>
            <th style={{ width: "22%" }}>{L.rightAnswer}</th>
            <th style={{ width: "4.5em" }}>{L.marks}</th>
          </tr>
        </thead>
        <tbody>
          {d.questions.map((q, i) => (
            <tr key={q.id}>
              <td>{n(i + 1)}</td>
              <td>
                {q.partLabel ? `(${q.partLabel}) ` : ""}
                {plain(q.stem)}
              </td>
              <td className={mark(q.outcome)}>{answerText(q, q.response)}</td>
              <td>{rightText(q)}</td>
              <td>
                {q.outcome === "pending" ? "…" : n(Number(q.score ?? 0))}/{n(q.marks)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </PdfShell>
  );
}
