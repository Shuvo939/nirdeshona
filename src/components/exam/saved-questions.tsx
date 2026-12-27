"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";

import { moveToFolder, removeFolder, reviseQuestions, saveFolder, saveQuestionNote, unsaveQuestions } from "@/app/actions/practice";
import { toast } from "@/components/community/toast";
import { Markdown } from "@/components/content/markdown";
import { InlineText } from "@/components/content/math";
import { BookmarkX, Check, CheckCircle2, Eye, EyeOff, FileDown, FolderOpen, FolderPlus, Layers, Loader2, MoreHorizontal, NotebookPen, PenLine, Play, Repeat, Search, Trash2, XCircle } from "@/components/icons";
import { PdfDocument, PdfShell } from "@/components/pdf/pdf";
import { SavedCards, type Flip } from "@/components/study/practice/cards";
import { SelectBar, SelectBox, selectBarBtn, useConfirm, useSelection } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { VoiceButton } from "@/components/ui/voice-button";
import { EMPTY_SETUP } from "@/lib/exam/builder";
import { COUNT_MAX, CUSTOM_TYPES } from "@/lib/exam/custom-input";
import { optionLetter } from "@/lib/exam/labels";
import { answerText, find, grouped, passes, SAVED_FILTERS, type SavedFilter, type SavedItem } from "@/lib/exam/saved-view";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import type { Dict } from "@/lib/i18n/dict";
import { practiceText } from "@/lib/i18n/practice";
import { cn } from "@/lib/utils";

const STEP = 30;
type Folder = { id: string; name: string };

/**
 * Saved questions: by subject and chapter, search, filters, the member's own collections and notes.
 * Answers stay covered until asked for. Whatever is shown or ticked can become an exam, cards,
 * revision or a printout, be put in a collection, or be taken off (30 days in the Trash).
 */
export function SavedQuestions({ items: initial, folders: firstFolders, locale, t, q }: { items: SavedItem[]; folders: Folder[]; locale: Locale; t: Dict["exams"]; q: Dict["quiz"] }) {
  const T = practiceText(locale).saved;
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [folders, setFolders] = useState(firstFolders);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<SavedFilter>("all");
  const [subject, setSubject] = useState("");
  const [folder, setFolder] = useState("");
  const [order, setOrder] = useState<"chapter" | "newest">("chapter");
  const [limit, setLimit] = useState(STEP);
  const [busy, setBusy] = useState("");
  const [sheet, setSheet] = useState<"" | "actions" | "move">("");
  const [naming, setNaming] = useState<{ id: string | null; name: string } | null>(null);
  const [cards, setCards] = useState<Flip[] | null>(null);
  const [pdf, setPdf] = useState<{ answers: boolean; items: SavedItem[] } | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const sel = useSelection();
  const n = (v: number) => formatNumber(v, locale);
  const tf = { true: t.true, false: t.false };

  const subjects = useMemo(() => {
    const m = new Map<string, { id: string; name: string; n: number }>();
    for (const i of items) if (i.subjectId) m.set(i.subjectId, { id: i.subjectId, name: i.subject ?? "", n: (m.get(i.subjectId)?.n ?? 0) + 1 });
    return [...m.values()];
  }, [items]);
  const shown = useMemo(() => find(items, { text, filter, subject, folder }), [items, text, filter, subject, folder]);
  const page = shown.slice(0, limit);
  const picked = sel.on ? items.filter((i) => sel.has(i.id)) : [];
  const target = picked.length ? picked : shown;
  const ids = target.map((i) => i.id);
  // An exam takes whole questions with a rule-checked answer: written ones and parts stay for the cards.
  const able = target.filter((i) => !i.parent && (CUSTOM_TYPES as readonly string[]).includes(i.type)).map((i) => i.id);

  async function exam() {
    if (!able.length) return toast(T.noExam);
    if (able.length > COUNT_MAX) return toast(T.many);
    setBusy("exam");
    const res = await fetch("/api/exams/custom", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...EMPTY_SETUP, source: "saved", questionIds: able, count: 0, secondsPerQuestion: 60, locale }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && data.attemptId) return router.push(`/${locale}/exams/attempt/${data.attemptId}`);
    setBusy("");
    toast(data.error === "max_attempts" ? practiceText(locale).limit : data.error === "invalid" ? T.noExam : T.failed);
  }

  async function revise() {
    setBusy("revise");
    const r = await reviseQuestions(ids).catch(() => ({ error: "x" }) as { n?: number; error?: string });
    setBusy("");
    setSheet("");
    toast(r.n === undefined ? T.failed : T.revised.replace("{n}", n(r.n)));
  }

  async function remove(list: SavedItem[]) {
    const D = DELETE_UI[locale];
    if (!list.length || !(await confirm({ title: D.unsaveTitle, count: list.length, confirmLabel: T.remove }))) return;
    const gone = new Set(list.map((i) => i.id));
    const r = await unsaveQuestions([...gone]).catch(() => ({ error: "x" }));
    if ("error" in r && r.error) return toast(T.failed);
    setItems((xs) => xs.filter((x) => !gone.has(x.id)));
    sel.stop();
    setSheet("");
    toast(T.removed.replace("{n}", n(gone.size)));
  }

  async function move(folderId: string | null) {
    setBusy("move");
    const r = await moveToFolder(ids, folderId).catch(() => ({ error: "x" }));
    setBusy("");
    if ("error" in r && r.error) return toast(T.failed);
    const moved = new Set(ids);
    setItems((xs) => xs.map((x) => (moved.has(x.id) ? { ...x, folderId } : x)));
    setSheet("");
    sel.stop();
    toast(T.moved);
  }

  async function nameFolder() {
    if (!naming?.name.trim()) return;
    setBusy("folder");
    const r = await saveFolder(naming.id, naming.name).catch(() => ({ error: "x" }) as { folder?: Folder; error?: string });
    setBusy("");
    if (!r.folder) return toast(r.error === "too_many" ? T.foldersMany : T.failed);
    const made = r.folder;
    setFolders((xs) => (naming.id ? xs.map((x) => (x.id === made.id ? made : x)) : [...xs, made]));
    setNaming(null);
    // Made while choosing where to put questions: they go straight in.
    if (sheet === "move") return move(made.id);
  }

  async function dropFolder(f: Folder) {
    if (!(await confirm({ title: T.removeFolderTitle, text: T.removeFolderText, confirmLabel: T.removeFolder }))) return;
    const r = await removeFolder(f.id).catch(() => ({ error: "x" }));
    if ("error" in r && r.error) return toast(T.failed);
    setFolders((xs) => xs.filter((x) => x.id !== f.id));
    setItems((xs) => xs.map((x) => (x.folderId === f.id ? { ...x, folderId: null } : x)));
    setFolder("");
    toast(T.folderGone);
  }

  const toCards = () => {
    setSheet("");
    setCards(target.map((i) => ({ id: i.id, front: [i.parent, i.stem].filter(Boolean).join("\n\n"), back: [answerText(i, tf), i.explanation].filter(Boolean).join("\n\n") || "–" })));
  };

  const active = folders.find((f) => f.id === folder);
  const pill = "inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-50";
  const chip = (on: boolean) => cn("inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition", on ? "bg-foreground text-background" : "bg-muted hover:bg-border/70");

  const nameForm = naming && (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void nameFolder();
      }}
    >
      <input autoFocus value={naming.name} onChange={(e) => setNaming({ ...naming, name: e.target.value })} maxLength={60} placeholder={T.folderPh} aria-label={T.folderName} className="h-11 min-w-0 flex-1 rounded-2xl bg-muted px-3.5 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
      <button disabled={!naming.name.trim() || busy === "folder"} className={cn(pill, "bg-foreground text-background")}>
        {busy === "folder" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {naming.id ? T.rename : T.create}
      </button>
    </form>
  );

  const card = (item: SavedItem) => (
    <Card
      key={item.id}
      item={item}
      locale={locale}
      t={t}
      q={q}
      folder={folders.find((f) => f.id === item.folderId)?.name ?? null}
      chapter={order === "newest"}
      select={sel.on ? { on: sel.has(item.id), toggle: () => sel.toggle(item.id) } : null}
      onRemove={() => void remove([item])}
      onNote={(note) => setItems((xs) => xs.map((x) => (x.id === item.id ? { ...x, note } : x)))}
    />
  );

  return (
    <div className="flex flex-col gap-3" data-saved-questions>
      {dialog}
      <section className="flex flex-col gap-3 bg-card p-3 shadow-soft max-sm:-mx-4 max-sm:px-4 sm:rounded-3xl sm:p-5">
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={q.search} className="h-11 w-full rounded-full bg-muted pl-10 pr-11 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
            <VoiceButton onText={setText} className="absolute right-0.5 top-1/2 -translate-y-1/2" />
          </label>
          <button type="button" onClick={() => (sel.on ? sel.stop() : sel.start())} className={cn(pill, "shrink-0 bg-muted hover:bg-border/70")} data-select>
            {T.select}
          </button>
        </div>

        <div role="group" aria-label={q.filterTitle} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {SAVED_FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} data-filter={f} title={f === "never" ? T.neverHint : undefined} onClick={() => (setFilter(f), setLimit(STEP))} className={chip(filter === f)}>
              {T.filters[f]} <span className="text-xs tabular-nums opacity-65">{n(items.filter((i) => passes(i, f)).length)}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select value={subject} onChange={(e) => (setSubject(e.target.value), setLimit(STEP))} aria-label={q.subjectLabel} className="h-11 min-w-0 rounded-2xl bg-muted px-3 text-sm font-medium">
            <option value="">{q.allSubjects}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({n(s.n)})
              </option>
            ))}
          </select>
          <select value={order} onChange={(e) => setOrder(e.target.value as typeof order)} aria-label={T.group} className="h-11 min-w-0 rounded-2xl bg-muted px-3 text-sm font-medium">
            <option value="chapter">{T.byChapter}</option>
            <option value="newest">{T.byNewest}</option>
          </select>
        </div>

        <div role="group" aria-label={T.folders} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" data-folders>
          {folders.length > 0 && (
            <>
              <button type="button" aria-pressed={!folder} onClick={() => setFolder("")} className={chip(!folder)}>
                {T.folderAll}
              </button>
              {folders.map((f) => (
                <button key={f.id} type="button" aria-pressed={folder === f.id} onClick={() => setFolder(f.id)} className={chip(folder === f.id)}>
                  <FolderOpen className="size-4" /> {f.name} <span className="text-xs tabular-nums opacity-65">{n(items.filter((i) => i.folderId === f.id).length)}</span>
                </button>
              ))}
              <button type="button" aria-pressed={folder === "none"} onClick={() => setFolder("none")} className={chip(folder === "none")}>
                {T.folderNone}
              </button>
            </>
          )}
          <button type="button" onClick={() => setNaming({ id: null, name: "" })} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground" data-new-folder>
            <FolderPlus className="size-4" /> {T.newFolder}
          </button>
        </div>
        {active && !naming && (
          <div className="flex gap-1 text-sm">
            <button type="button" onClick={() => setNaming({ id: active.id, name: active.name })} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
              <PenLine className="size-4" /> {T.rename}
            </button>
            <button type="button" onClick={() => void dropFolder(active)} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 font-semibold text-muted-foreground hover:bg-danger-soft hover:text-danger">
              <Trash2 className="size-4" /> {T.removeFolder}
            </button>
          </div>
        )}
        {sheet !== "move" && nameForm}

        {shown.length > 0 && !sel.on && (
          <div className="flex gap-2">
            <button type="button" onClick={() => void exam()} disabled={!!busy} className={cn(pill, "min-w-0 flex-1 bg-primary text-primary-foreground sm:flex-none sm:px-6")} data-saved-exam>
              {busy === "exam" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {T.exam} ({n(able.length)})
            </button>
            <button type="button" onClick={toCards} aria-label={T.cards} title={T.cards} className={cn(pill, "bg-muted hover:bg-border/70 max-sm:w-11 max-sm:px-0")} data-saved-flash>
              <Layers className="size-4" /> <span className="hidden sm:inline">{T.cards}</span>
            </button>
            <button type="button" onClick={() => setSheet("actions")} aria-label={T.actions} title={T.actions} className={cn(pill, "bg-muted hover:bg-border/70 max-sm:w-11 max-sm:px-0")} data-saved-actions>
              <MoreHorizontal className="size-4" /> <span className="hidden sm:inline">{T.actions}</span>
            </button>
          </div>
        )}
      </section>

      {sel.on && (
        <SelectBar locale={locale} count={picked.length} total={shown.length} onAll={() => sel.setAll(shown.map((i) => i.id))} onDone={sel.stop}>
          <button type="button" className={selectBarBtn} disabled={!picked.length || !!busy} onClick={() => void exam()}>
            {busy === "exam" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {T.exam}
          </button>
          <button type="button" className={selectBarBtn} disabled={!picked.length} onClick={() => setSheet("actions")} data-bulk-actions>
            <MoreHorizontal className="size-4" /> {T.actions}
          </button>
        </SelectBar>
      )}

      {shown.length === 0 ? (
        <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">{q.nothingMatches}</p>
      ) : order === "newest" ? (
        <ol className="flex flex-col gap-3">{page.map(card)}</ol>
      ) : (
        grouped(page).map((g) => (
          <section key={g.key} className="flex flex-col gap-3">
            <h2 className="mt-2 px-1 text-base font-semibold">{g.subject ?? T.noSubject}</h2>
            {g.chapters.map((c) => (
              <div key={c.key} className="flex flex-col gap-3">
                {(g.chapters.length > 1 || c.chapter) && <h3 className="px-1 text-sm font-medium text-muted-foreground">{c.chapter ?? T.noChapter}</h3>}
                <ol className="flex flex-col gap-3">{c.items.map(card)}</ol>
              </div>
            ))}
          </section>
        ))
      )}
      {shown.length > limit && (
        <button type="button" onClick={() => setLimit(limit + STEP)} className={cn(pill, "mx-auto bg-card shadow-soft")}>
          {q.showResults.replace("{n}", n(Math.min(STEP, shown.length - limit)))}
        </button>
      )}

      <Overlay open={sheet === "actions"} onClose={() => setSheet("")} side="bottom" title={practiceText(locale).nQuestions.replace("{n}", n(target.length))} closeLabel={T.card.close} z={80} className="sm:max-w-md">
        <div className="flex flex-col p-2 pb-4">
          <Action icon={<Layers className="size-5" />} label={T.cards} onClick={toCards} />
          <Action icon={busy === "revise" ? <Loader2 className="size-5 animate-spin" /> : <Repeat className="size-5" />} label={T.revise} onClick={() => void revise()} />
          <Action icon={<FileDown className="size-5" />} label={`${T.pdf}, ${T.pdfWith}`} onClick={() => (setSheet(""), setPdf({ answers: true, items: target }))} />
          <Action icon={<FileDown className="size-5" />} label={`${T.pdf}, ${T.pdfWithout}`} onClick={() => (setSheet(""), setPdf({ answers: false, items: target }))} />
          <Action icon={<FolderOpen className="size-5" />} label={T.move} onClick={() => (setNaming(null), setSheet("move"))} />
          {picked.length > 0 && <Action icon={<BookmarkX className="size-5" />} label={T.remove} danger onClick={() => void remove(picked)} />}
        </div>
      </Overlay>

      <Overlay open={sheet === "move"} onClose={() => (setSheet(""), setNaming(null))} side="bottom" title={T.move} closeLabel={T.card.close} z={80} className="sm:max-w-md">
        <div className="flex flex-col p-2 pb-4">
          {folders.map((f) => (
            <Action key={f.id} icon={<FolderOpen className="size-5" />} label={f.name} onClick={() => void move(f.id)} />
          ))}
          {folders.length > 0 && <Action icon={<XCircle className="size-5" />} label={T.folderNone} onClick={() => void move(null)} />}
          {naming ? <div className="p-2">{nameForm}</div> : <Action icon={<FolderPlus className="size-5" />} label={T.newFolder} onClick={() => setNaming({ id: null, name: "" })} />}
        </div>
      </Overlay>

      {cards && <SavedCards cards={cards} lang={locale} onClose={() => setCards(null)} />}
      {pdf && (
        <PdfDocument filename={T.pdfTitle} onDone={() => setPdf(null)}>
          <PdfShell kind={T.pdfTitle} footer={<>nirdeshona.com, {formatDate(new Date().toISOString(), locale)}</>}>
            <Paper items={pdf.items} answers={pdf.answers} locale={locale} tf={tf} title={T.answers} />
          </PdfShell>
        </PdfDocument>
      )}
    </div>
  );
}

function Action({ icon, label, danger, onClick }: { icon: ReactNode; label: string; danger?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex min-h-13 items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] font-medium hover:bg-muted", danger && "text-danger")}>
      {icon} {label}
    </button>
  );
}

/** Questions first, the answers on their own at the end, so the sheet can be used to practise. */
function Paper({ items, answers, locale, tf, title }: { items: SavedItem[]; answers: boolean; locale: Locale; tf: { true: string; false: string }; title: string }) {
  const n = (v: number) => formatNumber(v, locale);
  return (
    <div className="pdf-body">
      {items.map((i, k) => (
        <div key={i.id} style={{ breakInside: "avoid", marginBottom: "10pt" }}>
          <div style={{ display: "flex", gap: "6pt" }}>
            <b>{n(k + 1)}.</b>
            <div style={{ flex: 1 }}>
              {i.parent && <Markdown math>{i.parent}</Markdown>}
              <Markdown math>{i.stem}</Markdown>
              {i.options && i.options.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2pt 12pt", marginTop: "3pt" }}>
                  {i.options.map((o, j) => (
                    <div key={j}>
                      {optionLetter(j, i.language, locale)}) <InlineText text={i.type === "true_false" ? (o.text === "true" ? tf.true : o.text === "false" ? tf.false : o.text) : o.text} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
      {answers && (
        <>
          <h2 style={{ marginTop: "14pt" }}>{title}</h2>
          {items.map((i, k) => (
            <div key={i.id} style={{ breakInside: "avoid", marginBottom: "4pt" }}>
              <b>{n(k + 1)}.</b> <InlineText text={answerText(i, tf) || "–"} />
              {i.explanation && (
                <div className="pdf-meta">
                  <InlineText text={i.explanation} />
                </div>
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function Card({ item, folder, chapter, locale, t, q, select, onRemove, onNote }: { item: SavedItem; folder: string | null; chapter: boolean; locale: Locale; t: Dict["exams"]; q: Dict["quiz"]; select: { on: boolean; toggle: () => void } | null; onRemove: () => void; onNote: (note: string | null) => void }) {
  const T = practiceText(locale).saved;
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(item.note ?? "");
  const [saving, setSaving] = useState(false);
  const show = open || picked !== null;
  const word = (o: string) => (item.type === "true_false" ? (o === "true" ? t.true : o === "false" ? t.false : o) : o);
  const facts = [chapter ? [item.subject, item.chapter].filter(Boolean).join(", ") : null, q.levels[item.difficulty as "easy"] ?? null, folder, `${q.savedOn} ${formatDate(new Date(item.savedAt), locale)}`].filter(Boolean);
  const small = "inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-muted";

  return (
    <li className={cn("rounded-3xl bg-card p-4 shadow-soft sm:p-6", select?.on && "ring-2 ring-foreground")} data-saved-item>
      <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        {select && <SelectBox checked={select.on} onChange={select.toggle} label={T.select} />}
        {item.mastered ? <span className="font-semibold text-success">{T.filters.mastered}</span> : item.wrong && <span className="font-semibold text-danger">{q.missedBefore}</span>}
        <span className="min-w-0">{facts.join(", ")}</span>
      </div>
      {item.parent && (
        <details className="mb-2 rounded-2xl bg-muted/60 px-4 py-2.5 text-sm">
          <summary className="cursor-pointer font-medium text-muted-foreground">{T.part}</summary>
          <Markdown className="prose-nd mt-2" math>{item.parent}</Markdown>
        </details>
      )}
      <Markdown className="prose-nd" math>{item.stem}</Markdown>

      {item.options && item.options.length > 0 && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {item.options.map((o, j) => {
            const right = show && o.correct;
            const slip = picked === j && !o.correct;
            return (
              <li key={j}>
                <button type="button" disabled={show} onClick={() => setPicked(j)} className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm transition", right ? "bg-success-soft" : slip ? "bg-danger-soft" : "bg-muted/60", !show && "hover:bg-muted")}>
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold", right ? "bg-success text-white" : slip ? "bg-danger text-white" : "bg-card text-muted-foreground")}>{optionLetter(j, item.language, locale)}</span>
                  <span className="min-w-0 flex-1">
                    <InlineText text={word(o.text)} />
                  </span>
                  {right && <CheckCircle2 className="size-4 shrink-0 text-success" />}
                  {slip && <XCircle className="size-4 shrink-0 text-danger" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {picked !== null && item.options && (
        <p role="status" className={cn("mt-2 text-sm font-semibold", item.options[picked]?.correct ? "text-success" : "text-danger")}>
          {item.options[picked]?.correct ? q.right : q.wrongPick}
        </p>
      )}
      {show && (!item.options || item.options.length === 0) && item.answer && (
        <div className="mt-3 rounded-2xl bg-success-soft p-4 text-sm" data-answer>
          <p className="mb-1 font-semibold">{T.answer}</p>
          <Markdown className="prose-nd" math>{item.answer}</Markdown>
        </div>
      )}
      {show && item.explanation && (
        <div className="mt-3 rounded-2xl bg-muted p-4 text-sm leading-relaxed" data-explanation>
          <p className="mb-1 font-semibold">{t.explanation}</p>
          <InlineText text={item.explanation} />
        </div>
      )}
      {item.note && !noteOpen && (
        <p className="mt-3 flex gap-2 rounded-2xl bg-muted/60 p-3 text-sm">
          <NotebookPen className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> <span className="whitespace-pre-line">{item.note}</span>
        </p>
      )}
      {noteOpen && (
        <form
          className="mt-3 flex flex-col gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            const r = await saveQuestionNote(item.id, note).catch(() => ({ error: "x" }));
            setSaving(false);
            if (!("ok" in r && r.ok)) return toast(T.failed);
            onNote(note.trim() || null);
            setNoteOpen(false);
            toast(q.noteSaved);
          }}
        >
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} placeholder={q.notePh} aria-label={q.note} autoFocus className="rounded-2xl bg-muted px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-foreground/15" />
          <button disabled={saving} className="inline-flex h-11 items-center self-start rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {q.saveNote}
          </button>
        </form>
      )}

      {!select && (
        <div className="-mx-2 -mb-2 mt-2 flex items-center gap-1">
          <button type="button" onClick={() => (show ? (setOpen(false), setPicked(null)) : setOpen(true))} className={small} data-show-answer>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {show ? T.hide : T.show}
          </button>
          <button type="button" onClick={() => setNoteOpen((v) => !v)} className={cn(small, "text-muted-foreground")}>
            <NotebookPen className="size-4" /> {q.note}
          </button>
          <button type="button" onClick={onRemove} aria-label={q.remove} title={q.remove} className="ml-auto grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-danger-soft hover:text-danger">
            <BookmarkX className="size-4" />
          </button>
        </div>
      )}
    </li>
  );
}
