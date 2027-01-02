"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { CreditLine } from "@/components/credits/credit-line";
import { Eye, FileText, LoaderCircle, LogIn, ScanText, Trash2, TriangleAlert, Upload } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { accountKey } from "@/lib/account-storage";
import { loadChats, newChatId } from "@/lib/browser/chat-store";
import { handOver, takeFile } from "@/lib/browser/draft";
import { shelfAdd, shelfClaim, shelfFile, shelfFind, shelfGet, shelfList, shelfPut, shelfRemove, type ShelfMsg, type ShelfPdf, type ShelfRow } from "@/lib/browser/pdf-shelf";
import { figureOn, openPdf, pagesJpeg, textOf } from "@/lib/browser/pdf-text";
import { formatNumber, timeAgo, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import type { PdfJobResult, PdfResult } from "@/lib/pdfchat";
import { linesBehind, pageReadable } from "@/lib/pdfchat/find";
import { pageRanges, type PageJob, type PassageJob } from "@/lib/pdfchat/jobs";
import { mathInside } from "@/lib/pdfchat/layout";
import { aboutHere, isHard, pictureFor, picturesFor } from "@/lib/pdfchat/picture";
import { chunkPages, FILE_MAX, PAGES_MAX, pickChunks, readability, type Chunk } from "@/lib/pdfchat/rules";
import { cn, href } from "@/lib/utils";

import { useToolNav } from "../kit/nav";
import { useAsk } from "../kit/wait";
import { PagesDialog, ReadDialog } from "./dialogs";
import { pdfExample } from "./example";
import { PdfTalk } from "./talk";
import type { Target } from "./viewer";
import { useOwn } from "@/lib/browser/own-ai";
import { ownSay } from "@/lib/i18n/own-ai";

const PdfViewer = dynamic(() => import("./viewer").then((m) => m.PdfViewer), { ssr: false });

const GUEST = "guest";
const KEEP_MSGS = 60;
type Costs = { ask: number; job: number; scan: number };
type Failed = { ok?: undefined; error: string };

/**
 * The PDF assistant. The file is opened, read and kept on this device (lib/browser/pdf-shelf); a
 * question sends only the few passages that fit it. PDF and conversation side by side, two tabs on a phone.
 */
export function PdfTool({ lang, text: about, userId, credits }: { lang: Locale; text: string; userId: string | null; credits: { left: number; renewsAt: string | null; costs: Costs } | null }) {
  const own = useOwn("pdf", !!userId);
  const S = toolText(lang);
  const T = S.pdf;
  const n = (v: number) => formatNumber(v, lang);
  const router = useToolNav();
  const path = href(lang, "/study/pdf");
  const owner = userId ?? GUEST;
  const [shelf, setShelf] = useState<ShelfRow[] | null>(null);
  const [pdf, setPdf] = useState<ShelfPdf | null>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [example, setExample] = useState(false);
  const [opening, setOpening] = useState(false);
  const [reading, setReading] = useState<{ p: number; t: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"pdf" | "talk">("pdf");
  const [target, setTarget] = useState<Target | null>(null);
  const [question, setQuestion] = useState("");
  const [dialog, setDialog] = useState<PageJob | "quiz" | "read" | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [left, setLeft] = useState(credits?.left ?? 0);
  const asker = useAsk<PdfResult | Failed>("/api/study/pdf");
  const worker = useAsk<PdfJobResult | Failed>("/api/study/pdf/job");
  const [confirm, box] = useConfirm(lang);
  const input = useRef<HTMLInputElement>(null);
  const live = useRef<string | null>(null);
  const desk = useRef<HTMLDivElement>(null);

  const list = useCallback(() => shelfList(owner).then(setShelf), [owner]);
  useEffect(() => {
    void (async () => {
      if (userId) {
        await shelfClaim(GUEST, userId);
        await oldChats(userId);
      }
      await list();
    })();
  }, [userId, list]);

  // Whatever changed is kept, a moment later.
  useEffect(() => {
    if (!pdf || example) return;
    const t = window.setTimeout(() => void shelfPut({ ...pdf, msgs: pdf.msgs.filter((m) => !m.error).slice(-KEEP_MSGS), updatedAt: Date.now() }), 500);
    return () => window.clearTimeout(t);
  }, [pdf, example]);
  useEffect(() => () => void doc?.loadingTask.destroy(), [doc]);

  const change = useCallback((id: string, f: (p: ShelfPdf) => Partial<ShelfPdf>) => setPdf((p) => (p?.id === id ? { ...p, ...f(p) } : p)), []);

  async function show(p: ShelfPdf, d: PDFDocumentProxy | null, ready = false) {
    live.current = p.id;
    setExample(ready);
    setTarget(null);
    setError(null);
    setQuestion("");
    setPdf(p);
    setDoc(d);
    setTab(d ? "pdf" : "talk");
    window.setTimeout(() => desk.current?.scrollIntoView({ block: "start" }), 60);
    if (!d || p.text.length) return;
    // The pages are there at once; their text is read behind them.
    const total = Math.min(d.numPages, PAGES_MAX);
    setReading({ p: 0, t: total });
    try {
      const got = await textOf(d, 1, total, (at, t) => live.current === p.id && setReading({ p: at, t }), Infinity, () => live.current === p.id);
      if (live.current !== p.id) return;
      const text = got.map((x) => x.text);
      change(p.id, () => ({ text, hard: got.filter((x) => x.hard).map((x) => x.page), legacy: readability(text.join("\n")) === "legacy" }));
    } catch (err) {
      console.warn("[pdf] text", err);
      if (live.current === p.id) setError(T.errors.broken);
    } finally {
      if (live.current === p.id) setReading(null);
    }
  }

  async function open(file: File | undefined) {
    if (!file) return;
    if (input.current) input.current.value = "";
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return setError(T.errors.notPdf);
    if (file.size > FILE_MAX) return setError(T.errors.tooBig);
    setError(null);
    setOpening(true);
    try {
      const d = await openPdf(file);
      const had = await shelfFind(owner, file.name, file.size);
      const p = opened(had, owner, file, d.numPages);
      if (!(await shelfAdd(p, file))) toast(T.notKept);
      void show(p, d);
    } catch (err) {
      console.warn("[pdf] open", err);
      setError((err as Error)?.name === "PasswordException" ? T.errors.locked : T.errors.broken);
    } finally {
      setOpening(false);
    }
  }

  // A PDF chosen in Disha's box opens at once.
  useEffect(() => {
    const f = takeFile();
    if (f) queueMicrotask(() => void open(f));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the tool opens
  }, []);

  async function reopen(id: string) {
    setError(null);
    setOpening(true);
    const p = await shelfGet(owner, id);
    const file = p && (await shelfFile(id));
    const d = file && (await openPdf(file).catch(() => null));
    setOpening(false);
    if (p) void show(p, d || null);
    else setError(T.errors.broken);
  }

  async function sample() {
    setError(null);
    setOpening(true);
    try {
      const x = pdfExample(lang);
      const file = await fetch(x.file).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))));
      const d = await openPdf(file);
      await show({ id: "example", owner: GUEST, name: x.name, size: file.size, pages: d.numPages, text: [], read: [], legacy: false, msgs: x.msgs, page: 1, updatedAt: 0 }, d, true);
    } catch {
      setError(T.errors.unavailable);
    } finally {
      setOpening(false);
    }
  }

  function leave() {
    live.current = null;
    setPdf(null);
    setDoc(null);
    setReading(null);
    setExample(false);
    // The last change may still be waiting to be written.
    if (pdf && !example) void shelfPut({ ...pdf, msgs: pdf.msgs.filter((m) => !m.error).slice(-KEEP_MSGS), updatedAt: Date.now() }).then(list);
    window.scrollTo({ top: 0 });
  }

  async function remove(r: { id: string; name: string }) {
    if (!(await confirm({ title: T.removeTitle, text: T.removeText, mode: "forever" }))) return;
    if (pdf?.id === r.id) {
      live.current = null;
      setPdf(null);
      setDoc(null);
    }
    await shelfRemove(r.id);
    await list();
  }

  /** Text of each page that can be used; "" where the page must be read from its picture. */
  const raw = pdf?.text;
  const byPicture = pdf?.read;
  const legacy = pdf?.legacy;
  const texts = useMemo(() => raw?.map((t, i) => (byPicture?.includes(i + 1) ? t : legacy || !pageReadable(t) ? "" : t)) ?? [], [raw, byPicture, legacy]);
  const chunks = useMemo(() => chunkPages(texts.map((text, i) => ({ page: i + 1, text, read: byPicture?.includes(i + 1) }))), [texts, byPicture]);
  const hard = pdf?.hard;
  const shown = useMemo(() => texts.map((text, i) => ({ text, hard: !!hard?.includes(i + 1) })), [texts, hard]);
  /** Formulas and figures don't survive as text: the page's picture goes along. */
  const pictureOf = async (pages: number[]) => (doc && pages.length ? ((await pagesJpeg(doc, pages)) ?? undefined) : undefined);
  const unread = useMemo(() => texts.flatMap((t, i) => (t ? [] : [i + 1])), [texts]);

  const say = (id: string, ...m: ShelfMsg[]) => change(id, (p) => ({ msgs: [...p.msgs, ...m] }));
  const failure = (r: { status: number; body: object } | null): ShelfMsg => {
    const code = r && "error" in r.body ? String(r.body.error) : "";
    const key = (r?.status === 429 && code !== "quota" ? "slow" : code in T.errors ? code : "unavailable") as keyof typeof T.errors;
    if (key === "quota") setLeft((v) => Math.min(v, (credits?.costs.ask ?? 1) - 1));
    return { role: "assistant", text: ownSay(lang, code) ?? T.errors[key], error: true };
  };

  async function ask(raw: string) {
    const q = raw.trim();
    if (!pdf || q.length < 2 || working) return;
    const { id } = pdf;
    const prior = pdf.msgs.filter((m) => !m.error);
    const before = [...prior].reverse().find((m) => m.role === "user")?.text ?? "";
    // A short follow-up ("make it simpler") looks in the same place as the question before it.
    const here = aboutHere(q);
    const about = `${before && !here && q.split(/\s+/).length < 5 ? `${before} ` : ""}${q}${here ? ` page ${pdf.page}` : ""}`.slice(0, 1000);
    const picked = pickChunks(chunks, about);
    // The open page has no text of its own (a figure, a scan not read yet): it is shown instead.
    if (here && !texts[pdf.page - 1] && doc) picked.splice(0, picked.length, { page: pdf.page, text: "(no text could be read from this page: see its picture)" });
    say(id, { role: "user", text: q });
    setQuestion("");
    setWorking(T.thinking);
    const best = pictureFor(about, picked, shown);
    const picture = await pictureOf(doc && best && (best.sure || (await figureOn(doc, best.page))) ? [best.page] : []);
    const r = await asker.ask({ question: q, picture, fileName: pdf.name, chunks: picked, history: prior.map((m) => ({ role: m.role, text: m.text })).slice(-4), lang }, credits?.costs.ask);
    setWorking(null);
    if (r === "stopped") return say(id, { role: "assistant", text: T.stopped, error: true });
    if (!r?.body.ok) {
      setQuestion(q);
      return say(id, failure(r));
    }
    if (r.body.remaining !== null) setLeft(r.body.remaining);
    say(id, { role: "assistant", text: r.body.answer, pages: r.body.pages, ...(r.body.own && { own: true }) });
  }

  async function work(job: PageJob | PassageJob, asked: string, from: Chunk[], pages: string) {
    if (!pdf || working) return;
    const { id } = pdf;
    const whole = job === "summary" || job === "terms" || job === "questions";
    say(id, { role: "user", text: asked });
    setTab("talk");
    setWorking(whole ? T.making : T.thinking);
    const figures: number[] = [];
    if (whole && doc) for (const p of [...new Set(from.map((c) => c.page))].slice(0, 20)) if (await figureOn(doc, p)) figures.push(p);
    const picture = await pictureOf(whole ? picturesFor(from, shown, figures) : from.filter((c) => mathInside(c.text) && isHard(shown[c.page - 1])).map((c) => c.page).slice(0, 1));
    const r = await worker.ask({ job, picture, fileName: pdf.name, chunks: from, pages, lang }, credits?.costs.job);
    setWorking(null);
    if (r === "stopped") return say(id, { role: "assistant", text: whole ? S.stopped : T.stopped, error: true });
    if (!r?.body.ok) return say(id, failure(r));
    if (r.body.remaining !== null) setLeft(r.body.remaining);
    say(id, { role: "assistant", text: r.body.answer, items: r.body.items, pages: r.body.pages, job, ...(r.body.own && { own: true }), ...(whole ? { runId: r.body.runId } : {}) });
  }

  const picker = <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" id="pdf-file" onChange={(e) => void open(e.target.files?.[0])} />;
  const alert = error && (
    <p role="alert" className="flex items-start gap-2.5 rounded-2xl bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {error}
    </p>
  );

  if (!pdf)
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
        {box}
        {picker}
        <div className="flex flex-col gap-4">
          <section className="flex flex-col items-center gap-4 rounded-3xl bg-card px-5 py-8 text-center shadow-soft sm:py-12" data-pdf-start>
            <button type="button" disabled={opening} onClick={() => input.current?.click()} className="inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background disabled:opacity-60" data-pdf-pick>
              {opening ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />} {opening ? T.opening : T.pick}
            </button>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{T.pickText}</p>
          </section>
          {alert}
          {!!shelf?.length && (
            <section className="rounded-3xl bg-card p-3 shadow-soft" data-pdf-shelf>
              <h2 className="px-3 pb-1 pt-2 font-bold">{T.shelf}</h2>
              <ul>
                {shelf.map((r) => (
                  <li key={r.id} className="flex items-center gap-1 rounded-2xl hover:bg-muted">
                    <button type="button" disabled={opening} onClick={() => void reopen(r.id)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left">
                      <FileText className="size-5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0">
                        <span className="line-clamp-1 break-all text-sm font-semibold">{r.name}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {T.at.replace("{p}", n(r.page)).replace("{n}", n(r.pages))}, {timeAgo(new Date(r.updatedAt).toISOString(), lang)}
                        </span>
                      </span>
                    </button>
                    <button type="button" onClick={() => void remove(r)} aria-label={T.remove.replace("{t}", r.name)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-danger">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="rounded-3xl bg-card p-5 shadow-soft lg:sticky lg:top-16">
          <h2 className="font-bold">{S.how}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{about}</p>
          <button type="button" disabled={opening} onClick={() => void sample()} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70" data-show-example>
            <Eye className="size-4" /> {S.example}
          </button>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{T.note}</p>
        </aside>
      </div>
    );

  const noText = !reading && !chunks.length;
  const many = unread.length > 0 && unread.length >= texts.length / 3;
  const small = "inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70";
  let closed = null;
  if (example) closed = <p className="px-1 text-sm">{S.exampleNote}</p>;
  else if (reading)
    closed = (
      <p role="status" className="flex items-center gap-2.5 px-1 text-sm">
        <LoaderCircle className="size-4 shrink-0 animate-spin" /> {T.reading.replace("{p}", n(reading.p)).replace("{t}", n(reading.t))}
      </p>
    );
  else if (noText)
    closed = (
      <button type="button" onClick={() => (doc ? setDialog("read") : input.current?.click())} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
        <ScanText className="size-4" /> {doc ? T.readTitle : T.pick}
      </button>
    );
  else if (!userId)
    closed = (
      <Link href={`/${lang}/login?next=${encodeURIComponent(path)}`} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
        <LogIn className="size-4" /> {T.login}
      </Link>
    );
  else if (credits && left < credits.costs.ask && !own.goes(true)) closed = <CreditLine cost={credits.costs.ask} left={left} renewsAt={credits.renewsAt} lang={lang} tool="pdf" />;

  const toPage = (page: number, q: string, a: string) => {
    setTab("pdf");
    setTarget({ page, lines: (l) => linesBehind(l, q, a) });
  };
  const toQuiz = (from: Chunk[], pages: string) => {
    handOver("quiz", { text: from.map((c) => c.text).join("\n"), title: `${pdf.name.replace(/\.pdf$/i, "")}, ${T.page.replace("{n}", pages)}` });
    router.push(href(lang, "/study/quiz-maker"));
  };

  return (
    <div ref={desk} className="flex scroll-mt-16 flex-col gap-3 sm:scroll-mt-20" data-pdf-open>
      {box}
      {picker}
      <div className="flex items-center gap-2 rounded-3xl bg-card p-2 pl-4 shadow-soft">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{pdf.name}</p>
        <button type="button" onClick={leave} className={small} data-pdf-leave>
          {example ? S.exampleBack : T.others}
        </button>
      </div>
      {alert}
      {!reading && many && doc && !example && (
        <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:items-center" data-pdf-scanned>
          <p className="min-w-0 flex-1 text-sm leading-relaxed">{pdf.legacy ? T.legacy : T.scanned.replace("{p}", pageRanges(unread, n).slice(0, 80))}</p>
          <button type="button" onClick={() => setDialog("read")} className={cn(small, "shrink-0 self-start")} data-pdf-read-open>
            <ScanText className="size-4" /> {T.readTitle}
          </button>
        </div>
      )}
      {!doc && <p className="rounded-2xl bg-card px-4 py-3 text-sm leading-relaxed shadow-soft">{T.noFile}</p>}
      {doc && (
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-card p-1 shadow-soft lg:hidden">
          {(["pdf", "talk"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="h-11 rounded-full text-sm font-semibold aria-selected:bg-foreground aria-selected:text-background" data-pdf-tab={k}>
              {k === "pdf" ? T.pdfTab : T.talkTab}
            </button>
          ))}
        </div>
      )}
      <div className={cn("lg:grid lg:h-[calc(100dvh-10rem)] lg:min-h-[30rem] lg:gap-4", doc ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : "lg:mx-auto lg:w-full lg:max-w-2xl")}>
        {doc && (
          <div className={cn("h-[calc(100dvh-15.5rem)] min-h-[22rem] lg:h-full lg:min-h-0", tab !== "pdf" && "max-lg:hidden")}>
            <PdfViewer
              key={pdf.id}
              doc={doc}
              texts={texts}
              lang={lang}
              start={pdf.page}
              target={target}
              canAsk={!closed}
              onPage={(page) => change(pdf.id, () => ({ page }))}
              onPassage={(job, text, page) => void work(job, `${{ explain: T.explain, translate: T.translate, ask: T.makeQuestions }[job]}: “${text}”`, [{ page, text }], "")}
            />
          </div>
        )}
        <div className={cn("lg:min-h-0", doc && tab !== "talk" && "max-lg:hidden")}>
          <PdfTalk
            lang={lang}
            name={pdf.name.replace(/\.pdf$/i, "")}
            msgs={pdf.msgs}
            busy={working}
            closed={closed}
            text={question}
            onText={setQuestion}
            onAsk={(q) => void ask(q)}
            onJob={setDialog}
            onStop={() => (asker.stop(), worker.stop())}
            onPage={toPage}
            onClear={example ? undefined : () => void confirm({ title: T.clearTitle, text: T.clearText, mode: "forever" }).then((ok) => ok && change(pdf.id, () => ({ msgs: [] })))}
            signedIn={!!userId && !example}
            foot={
              <>
                {!closed && credits && <CreditLine cost={credits.costs.ask} left={left} renewsAt={credits.renewsAt} lang={lang} tool="pdf" />}
                {!closed && !many && unread.length > 0 && doc && (
                  <button type="button" onClick={() => setDialog("read")} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
                    <ScanText className="size-3.5" /> {T.someUnread.replace("{n}", n(unread.length))}
                  </button>
                )}
              </>
            }
          />
        </div>
      </div>
      <p className="px-1 text-xs leading-relaxed text-muted-foreground">{T.note}</p>

      {dialog && dialog !== "read" && (
        <PagesDialog
          lang={lang}
          job={dialog}
          chunks={chunks}
          pages={texts.length}
          now={Math.min(pdf.page, texts.length)}
          credits={dialog === "quiz" || !credits ? null : { cost: credits.costs.job, left, renewsAt: credits.renewsAt }}
          onClose={() => setDialog(null)}
          onGo={(from, pages) => {
            setDialog(null);
            if (dialog === "quiz") return toQuiz(from, pages);
            void work(dialog, `${T.jobs[dialog]}, ${T.page.replace("{n}", pages)}`, from, pages);
          }}
        />
      )}
      {dialog === "read" && doc && (
        <ReadDialog
          lang={lang}
          doc={doc}
          unread={unread}
          now={pdf.page}
          credits={credits && { cost: credits.costs.scan, left, renewsAt: credits.renewsAt }}
          onClose={() => setDialog(null)}
          onRead={(page, text) => change(pdf.id, (p) => ({ text: p.text.map((t, i) => (i + 1 === page ? text : t)), read: [...new Set([...p.read, page])] }))}
          onLeft={setLeft}
        />
      )}
    </div>
  );
}

/** The PDF as it goes on the shelf: with what was there before, if it was opened earlier. */
const opened = (had: ShelfPdf | null, owner: string, file: File, pages: number): ShelfPdf =>
  had
    ? { ...had, size: file.size, pages, updatedAt: Date.now(), ...(had.size ? {} : { text: [], read: [] }) }
    : { id: newChatId(), owner, name: file.name, size: file.size, pages, text: [], read: [], legacy: false, msgs: [], page: 1, updatedAt: Date.now() };

/** Conversations from before files were kept (their text was in localStorage) move to the shelf once. */
async function oldChats(userId: string) {
  const KEY = "nd.study.pdf.v1";
  const old = loadChats<ShelfMsg, { name: string; pages: number; chunks: Chunk[] }>(KEY, userId).filter((c) => c.extra);
  for (const c of old) {
    const { name, pages, chunks } = c.extra!;
    const text = Array.from({ length: pages }, (_, i) => chunks.filter((x) => x.page === i + 1).map((x) => x.text).join("\n"));
    if (!(await shelfPut({ id: c.id, owner: userId, name, size: 0, pages, text, read: text.map((_, i) => i + 1), legacy: false, msgs: c.msgs, page: 1, updatedAt: c.updatedAt }))) return;
  }
  try {
    localStorage.removeItem(accountKey(KEY, userId));
  } catch {
    /* private mode */
  }
}
