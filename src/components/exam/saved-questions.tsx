"use client";

import { InlineText } from "@/components/content/math";
import { BookmarkX, CheckCircle2, Eye, EyeOff, Loader2, NotebookPen, Printer, Search, Shuffle, SlidersHorizontal, XCircle } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { saveQuestionNote, unsaveQuestion } from "@/app/actions/practice";
import { toast } from "@/components/community/toast";
import { useConfirm } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { Markdown } from "@/components/content/markdown";
import { optionLetter } from "@/lib/exam/labels";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export type SavedItem = {
  id: string;
  type: string;
  /** The question's own language: its option letters (A, B or ক, খ) follow it, not the page. */
  language: string | null;
  stem: string;
  explanation: string | null;
  savedAt: string;
  options: { text: string; correct: boolean }[] | null;
  answer: string | null;
  note: string | null;
  difficulty: string;
  subjectId: string | null;
  subject: string | null;
  level: string | null;
  chapter: string | null;
  wrong: boolean;
};

type Sort = "newest" | "oldest" | "subject";

/**
 * Saved questions to revise: search, filter by subject / past mistakes / notes, sort, two modes
 * (review with answers, or test yourself and reveal), a personal note on each, remove with undo,
 * a quiz made from the filtered list, and print.
 */
export function SavedQuestions({ items: initial, locale, t, q }: { items: SavedItem[]; locale: Locale; t: Dict["exams"]; q: Dict["quiz"] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("");
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [onlyNotes, setOnlyNotes] = useState(false);
  const [sort, setSort] = useState<Sort>("newest");
  const [mode, setMode] = useState<"review" | "practice">("review");
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [confirm, dialog] = useConfirm(locale);
  const n = (v: number) => formatNumber(v, locale);

  const subjects = useMemo(() => {
    const m = new Map<string, { id: string; name: string; n: number }>();
    for (const i of items) if (i.subjectId) m.set(i.subjectId, { id: i.subjectId, name: i.subject ?? "—", n: (m.get(i.subjectId)?.n ?? 0) + 1 });
    return [...m.values()];
  }, [items]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = items.filter(
      (i) =>
        (!subject || i.subjectId === subject) &&
        (!onlyWrong || i.wrong) &&
        (!onlyNotes || !!i.note) &&
        (!needle || `${i.stem} ${i.explanation ?? ""} ${i.note ?? ""} ${i.chapter ?? ""}`.toLowerCase().includes(needle)),
    );
    return [...list].sort((a, b) =>
      sort === "oldest" ? a.savedAt.localeCompare(b.savedAt) : sort === "subject" ? (a.subject ?? "").localeCompare(b.subject ?? "") : b.savedAt.localeCompare(a.savedAt),
    );
  }, [items, query, subject, onlyWrong, onlyNotes, sort]);

  const remove = async (item: SavedItem) => {
    const D = DELETE_UI[locale];
    if (!(await confirm({ title: D.unsaveTitle, text: D.unsaveText, confirmLabel: D.remove }))) return;
    setItems((xs) => xs.filter((x) => x.id !== item.id));
    const r = await unsaveQuestion(item.id).catch(() => ({ error: "x" }));
    if ("error" in r && r.error) {
      setItems((xs) => [item, ...xs]);
      toast(t.notOpen);
    } else toast(q.removed);
  };

  const quiz = async () => {
    setBusy(true);
    const size = [5, 10, 20, 30, 50].find((s) => s >= Math.min(shown.length, 50)) ?? 50;
    const res = await fetch("/api/exams/custom", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ source: "saved", subjectIds: subject ? [subject] : [], count: size, secondsPerQuestion: 60, shuffleOptions: true, locale }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && data.attemptId) return router.push(`/${locale}/exams/attempt/${data.attemptId}`);
    setBusy(false);
    toast(data.error === "max_attempts" ? t.quizLimit : q.tooFew);
  };

  // How many filters are on (shown on the Filters button).
  const active = [!!subject, onlyWrong, onlyNotes, sort !== "newest"].filter(Boolean).length;
  const stats: [string, number][] = [
    [q.total, items.length],
    [q.mistakesCount, items.filter((i) => i.wrong).length],
    [q.withNotes, items.filter((i) => i.note).length],
    [q.subjectsCount, subjects.length],
  ];

  return (
    <div className="flex flex-col gap-3">
      {dialog}
      {/* One tidy toolbar (LinkedIn-style): search + filters, a one-line summary, the quiz. Filters and the
          view live in a sheet instead of rows of chips. */}
      <section className="flex flex-col gap-2.5 bg-card p-3 shadow-soft print:hidden sm:rounded-2xl sm:p-4">
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={q.search} className="h-10 w-full rounded-full bg-muted pl-10 pr-11 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
            <VoiceButton onText={setQuery} className="absolute right-0.5 top-1/2 -translate-y-1/2" />
          </label>
          <button type="button" onClick={() => setSheet(true)} className={cn("relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition", active ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10")}>
            <SlidersHorizontal className="size-4" /> {q.filterBtn}
            {active > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-background px-1 text-[11px] font-bold text-foreground">{n(active)}</span>}
          </button>
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
          {stats.map(([label, v]) => (
            <span key={label}>
              <b className="font-semibold text-foreground">{n(v)}</b> {label}
            </span>
          ))}
          <span className="ml-auto inline-flex items-center gap-1 font-medium text-foreground/80">
            {mode === "review" ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />} {mode === "review" ? q.modeReview : q.modePractice}
          </span>
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={quiz} disabled={busy || shown.length < 3} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Shuffle className="size-4" />} {q.quizFromSaved}
          </button>
          <button type="button" onClick={() => window.print()} title={q.print} aria-label={q.print} className="grid size-10 shrink-0 place-items-center rounded-full bg-muted hover:bg-foreground/10">
            <Printer className="size-4" />
          </button>
        </div>
        {shown.length > 0 && shown.length < 3 && <p className="text-center text-xs text-muted-foreground">{q.quizNeedThree}</p>}
      </section>

      <Overlay open={sheet} onClose={() => setSheet(false)} side="bottom" title={q.filterTitle} closeLabel={q.showResults.replace("{n}", n(shown.length))} z={80} className="sm:max-w-md">
        <div className="flex flex-col gap-5 p-4 pb-6">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {q.subjectLabel}
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="h-11 rounded-xl bg-muted px-3 text-[15px] font-normal">
              <option value="">{q.allSubjects}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({n(s.n)})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {q.sortLabel}
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-11 rounded-xl bg-muted px-3 text-[15px] font-normal">
              <option value="newest">{q.sortNewest}</option>
              <option value="oldest">{q.sortOldest}</option>
              <option value="subject">{q.sortSubject}</option>
            </select>
          </label>
          <div className="flex flex-col divide-y divide-border rounded-2xl bg-muted/60">
            {(
              [
                [q.onlyMistakes, onlyWrong, setOnlyWrong],
                [q.withNotes, onlyNotes, setOnlyNotes],
              ] as const
            ).map(([label, on, set]) => (
              <label key={label} className="flex items-center justify-between gap-3 px-4 py-3 text-[15px] font-medium">
                {label}
                <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="size-5 accent-foreground" />
              </label>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">{q.viewLabel}</span>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-sm font-semibold">
              {(["review", "practice"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} className={cn("flex h-9 items-center justify-center gap-1.5 rounded-full transition", mode === m ? "bg-card shadow-soft" : "text-muted-foreground")}>
                  {m === "review" ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  {m === "review" ? q.modeReview : q.modePractice}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => (setSubject(""), setOnlyWrong(false), setOnlyNotes(false), setSort("newest"))} className="h-11 rounded-full bg-muted text-sm font-semibold">
              {q.clearFilters}
            </button>
            <button type="button" onClick={() => setSheet(false)} className="h-11 rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {q.showResults.replace("{n}", n(shown.length))}
            </button>
          </div>
        </div>
      </Overlay>

      {shown.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{q.nothingMatches}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {shown.map((item, i) => (
            <Card
              key={`${item.id}-${mode}`}
              item={item}
              index={i}
              mode={mode}
              locale={locale}
              t={t}
              q={q}
              onRemove={() => remove(item)}
              onNote={(note) => setItems((xs) => xs.map((x) => (x.id === item.id ? { ...x, note } : x)))}
            />
          ))}
        </ol>
      )}
    </div>
  );
}

function Card({
  item,
  index,
  mode,
  locale,
  t,
  q,
  onRemove,
  onNote,
}: {
  item: SavedItem;
  index: number;
  mode: "review" | "practice";
  locale: Locale;
  t: Dict["exams"];
  q: Dict["quiz"];
  onRemove: () => void;
  onNote: (note: string | null) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(mode === "review");
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(item.note ?? "");
  const [saving, setSaving] = useState(false);
  const show = revealed || picked !== null;
  const optText = (o: string) => (item.type === "true_false" ? (o === "true" ? t.true : o === "false" ? t.false : o) : o);

  return (
    <li className="sheet break-inside-avoid rounded-3xl bg-card p-4 shadow-soft sm:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="rounded-full bg-foreground px-2 py-0.5 font-bold text-background tabular-nums">{formatNumber(index + 1, locale)}</span>
        {item.subject && <span className="rounded-full bg-muted px-2 py-0.5 font-medium">{item.subject}</span>}
        {item.chapter && <span className="max-w-[12rem] truncate rounded-full border border-border px-2 py-0.5 text-muted-foreground">{item.chapter}</span>}
        <span className="rounded-full border border-border px-2 py-0.5 text-muted-foreground">{q.levels[item.difficulty as "easy"] ?? item.difficulty}</span>
        {item.wrong && <span className="rounded-full bg-danger-soft px-2 py-0.5 font-semibold text-danger">{q.missedBefore}</span>}
        <span className="ml-auto text-muted-foreground">
          {q.savedOn} {formatDate(new Date(item.savedAt), locale)}
        </span>
      </div>
      <Markdown className="prose-nd" math>{item.stem}</Markdown>

      {item.options && item.options.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {item.options.map((o, j) => {
            const correct = show && o.correct;
            const wrongPick = picked === j && !o.correct;
            return (
              <li key={j}>
                <button
                  type="button"
                  disabled={mode === "review" || picked !== null}
                  onClick={() => setPicked(j)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left text-sm transition disabled:cursor-default",
                    correct ? "border-success bg-success-soft" : wrongPick ? "border-danger bg-danger-soft" : "border-border",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold",
                      correct ? "bg-success text-white" : wrongPick ? "bg-danger text-white" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {optionLetter(j, item.language, locale)}
                  </span>
                  <span className="flex-1">{optText(o.text)}</span>
                  {correct && <CheckCircle2 className="size-4 text-success" />}
                  {wrongPick && <XCircle className="size-4 text-danger" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {picked !== null && item.options && (
        <p className={cn("mt-2 text-sm font-semibold", item.options[picked]?.correct ? "text-success" : "text-danger")}>{item.options[picked]?.correct ? q.right : q.wrongPick}</p>
      )}

      {(!item.options || item.options.length === 0) && item.answer && show && (
        <p className="mt-4 rounded-2xl bg-success-soft p-4 text-sm">
          <span className="font-semibold">{t.correctAnswer}: </span>
          {item.answer}
        </p>
      )}
      {item.explanation && show && (
        <p className="mt-3 rounded-2xl bg-muted p-4 text-sm leading-relaxed">
          <span className="font-semibold">{t.explanation}: </span>
          <InlineText text={item.explanation} />
        </p>
      )}
      {item.note && !noteOpen && (
        <p className="mt-3 flex gap-2 rounded-2xl border border-dashed border-border p-3 text-sm">
          <NotebookPen className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> <span className="whitespace-pre-line">{item.note}</span>
        </p>
      )}

      {noteOpen && (
        <form
          className="mt-3 flex flex-col gap-2 print:hidden"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            const r = await saveQuestionNote(item.id, note).catch(() => ({ error: "x" }));
            setSaving(false);
            if ("ok" in r && r.ok) {
              onNote(note.trim() || null);
              setNoteOpen(false);
              toast(q.noteSaved);
            }
          }}
        >
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder={q.notePh}
            className="rounded-2xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-foreground"
            autoFocus
          />
          <button disabled={saving} className="self-start rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {q.saveNote}
          </button>
        </form>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-border pt-3 print:hidden">
        {mode === "practice" && (
          <button type="button" onClick={() => setRevealed((v) => !v)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-muted">
            {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {revealed ? q.hideAnswer : q.showAnswer}
          </button>
        )}
        <button
          type="button"
          onClick={() => setNoteOpen((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <NotebookPen className="size-4" /> {q.note}
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-danger-soft hover:text-danger"
        >
          <BookmarkX className="size-4" /> {q.remove}
        </button>
      </div>
    </li>
  );
}
