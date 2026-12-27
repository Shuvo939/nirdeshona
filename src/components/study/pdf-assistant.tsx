"use client";

import { CreditLine, type ToolCredits } from "@/components/credits/credit-line";
import { FileText, RotateCcw, SendHorizontal, Sparkles, Upload } from "@/components/icons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";

import { MATH_PARTS, MD_MATH, tidyTex } from "@/components/content/md-math";
import { loadChats, newChatId, saveChats, type StoredChat } from "@/lib/browser/chat-store";
import { loadPdfJs } from "@/lib/browser/libs";
import type { Dict } from "@/lib/i18n/dict";
import { formatNumber } from "@/lib/i18n/config";
import { chunkPages, FILE_MAX, PAGES_MAX, pickChunks, QUESTION_MAX, readability, type Chunk, type PdfPage } from "@/lib/pdfchat/rules";
import { cn } from "@/lib/utils";

import { ChatsMenu } from "./chats-menu";

type L = Dict["study"]["pdf"];
type Msg = { role: "user" | "assistant"; text: string; pages?: number[]; error?: boolean };
type Reply = { ok: true; answer: string; pages: number[]; remaining: number | null } | { ok: false; error: keyof L["errors"] };
type Doc = { name: string; pages: number; chunks: Chunk[] };

const STORE = "nd.study.pdf.v1";
const KEEP = 5;
/** The page text is kept with each conversation, so a PDF reopens without picking the file again. */
const BUDGET = 1_500_000;

/** Text of every page (up to PAGES_MAX), read in the browser with pdf.js. */
async function readPdf(file: File, onPage: (p: number, t: number) => void): Promise<PdfPage[]> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await task.promise;
  const total = Math.min(pdf.numPages, PAGES_MAX);
  const pages: PdfPage[] = [];
  for (let i = 1; i <= total; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) if ("str" in item) text += item.str + (item.hasEOL ? "\n" : "");
    pages.push({ page: i, text: text.normalize("NFC") });
    page.cleanup();
    onPage(i, total);
  }
  await task.destroy();
  return pages;
}

/**
 * The PDF assistant: the PDF is read on this device; each question goes to the server with the
 * few page-tagged excerpts that fit it (lib/pdfchat). Nothing is uploaded or stored on the server.
 * The last few PDFs (their text and the conversation) are kept on this device for this account, so
 * leaving the page loses nothing; "Earlier chats" reopens one without picking the file again.
 */
export function PdfAssistant({
  L,
  lang,
  userId,
  credits,
  C,
}: {
  L: L;
  lang: "bn" | "en";
  userId: string;
  credits: ToolCredits;
  C: Dict["study"]["chats"];
}) {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [chatId, setChatId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ p: number; t: number } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(credits.left);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const num = (x: number) => formatNumber(x, lang);
  const out = remaining < credits.cost;

  // Reopen the latest PDF and its conversation after hydration.
  useEffect(() => {
    const last = loadChats<Msg, Doc>(STORE, userId).find((c) => c.extra);
    if (!last?.extra) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore this device's conversation after hydration
    setChatId(last.id);
    setDoc(last.extra);
    setMsgs(last.msgs);
  }, [userId]);
  // Keep the open PDF and its conversation on this device whenever they change.
  useEffect(() => {
    if (!chatId || !doc) return;
    const all = loadChats<Msg, Doc>(STORE, userId).filter((c) => c.id !== chatId);
    const mine: StoredChat<Msg, Doc> = { id: chatId, title: doc.name, updatedAt: Date.now(), msgs: msgs.filter((m) => !m.error).slice(-30), extra: doc };
    saveChats(STORE, userId, [mine, ...all], KEEP, BUDGET);
  }, [msgs, doc, chatId, userId]);

  const pick = (id: string) => {
    const c = loadChats<Msg, Doc>(STORE, userId).find((x) => x.id === id);
    if (!c?.extra) return;
    setChatId(c.id);
    setDoc(c.extra);
    setMsgs(c.msgs);
    setFileError(null);
  };
  const fresh = () => {
    setChatId(null);
    setDoc(null);
    setMsgs([]);
    setText("");
  };
  const remove = (id: string) => {
    saveChats(STORE, userId, loadChats<Msg, Doc>(STORE, userId).filter((c) => c.id !== id), KEEP, BUDGET);
    if (id === chatId) fresh();
  };
  const menu = (
    <ChatsMenu
      load={() => loadChats<Msg, Doc>(STORE, userId).filter((c) => c.extra).map((c) => ({ id: c.id, title: c.title, updatedAt: c.updatedAt, note: L.pages.replace("{n}", num(c.extra!.pages)) }))}
      current={chatId}
      onPick={pick}
      onNew={fresh}
      onRemove={remove}
      C={C}
      lang={lang}
      canNew={false}
    />
  );

  async function open(file: File | undefined) {
    if (!file) return;
    setFileError(null);
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return setFileError(L.errors.notPdf);
    if (file.size > FILE_MAX) return setFileError(L.errors.tooBig);
    setProgress({ p: 0, t: 0 });
    try {
      const pages = await readPdf(file, (p, t) => setProgress({ p, t }));
      const all = pages.map((p) => p.text).join("\n");
      const r = readability(all);
      if (r !== "ok") return setFileError(L.errors[r]);
      setDoc({ name: file.name, pages: pages.length, chunks: chunkPages(pages) });
      setChatId(newChatId());
      setMsgs([]);
    } catch (err) {
      console.warn("[pdf] read", err);
      setFileError(L.errors.broken);
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  async function ask(question: string) {
    const q = question.trim();
    if (!doc || q.length < 2 || busy) return;
    const prior = msgs.filter((m) => !m.error);
    const lastAsked = [...prior].reverse().find((m) => m.role === "user")?.text ?? "";
    let chunks = pickChunks(doc.chunks, q);
    // A short follow-up ("আরও সহজ করে") looks in the same place as the question before it.
    if (lastAsked && q.split(/\s+/).length < 5) chunks = pickChunks(doc.chunks, `${lastAsked} ${q}`);
    const history = prior.map((m) => ({ role: m.role, text: m.text })).slice(-4);
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setText("");
    setBusy(true);
    try {
      const res = await fetch("/api/study/pdf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, fileName: doc.name, chunks, history, lang }) });
      const r = (await res.json().catch(() => ({ ok: false, error: res.status === 429 ? "slow" : "unavailable" }))) as Reply | { error: string };
      if ("ok" in r && r.ok) {
        setMsgs((m) => [...m, { role: "assistant", text: r.answer, pages: r.pages }]);
        if (r.remaining !== null) setRemaining(r.remaining);
      } else {
        const code = ("error" in r && r.error in L.errors ? r.error : res.status === 429 ? "slow" : "unavailable") as keyof L["errors"];
        if (code === "quota") setRemaining((v) => Math.min(v, credits.cost - 1));
        setMsgs((m) => [...m, { role: "assistant", text: L.errors[code], error: true }]);
      }
    } catch {
      setMsgs((m) => [...m, { role: "assistant", text: L.errors.unavailable, error: true }]);
    } finally {
      setBusy(false);
      window.setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(text);
  }

  const picker = (
    <input ref={input} type="file" accept="application/pdf,.pdf" className="sr-only" id="pdf-file" onChange={(e) => void open(e.target.files?.[0])} />
  );

  if (!doc) {
    return (
      <div className="flex flex-col gap-4">
        {menu}
        <section className="flex flex-col items-center gap-4 rounded-3xl bg-card p-6 text-center shadow-soft sm:p-10">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
            <FileText className="size-6" />
          </span>
          {picker}
          {progress ? (
            <p className="text-sm font-semibold tabular-nums" aria-live="polite">
              {L.reading.replace("{p}", num(progress.p)).replace("{t}", progress.t ? num(progress.t) : "…")}
            </p>
          ) : (
            <label htmlFor="pdf-file" className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
              <Upload className="size-4" /> {L.pick}
            </label>
          )}
          <p className="max-w-md text-xs text-muted-foreground">{L.pickText}</p>
          {fileError && (
            <p role="alert" className="text-sm text-danger">
              {fileError}
            </p>
          )}
        </section>
        <CreditLine cost={credits.cost} left={remaining} renewsAt={credits.renewsAt} lang={lang} className="px-1" />
        <p className="text-xs text-muted-foreground">{L.note}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {menu}
      <section className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
          <FileText className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{doc.name}</p>
          <p className="text-xs text-muted-foreground">{L.pages.replace("{n}", num(doc.pages))}</p>
        </div>
        {picker}
        {progress ? (
          <span className="text-xs tabular-nums text-muted-foreground">{L.reading.replace("{p}", num(progress.p)).replace("{t}", progress.t ? num(progress.t) : "…")}</span>
        ) : (
          <label htmlFor="pdf-file" className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold hover:bg-muted">
            <RotateCcw className="size-3.5" /> {L.change}
          </label>
        )}
      </section>
      {fileError && (
        <p role="alert" className="text-sm text-danger">
          {fileError}
        </p>
      )}

      {msgs.length === 0 ? (
        <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4 text-accent" /> {L.try}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {L.examples.map((x) => (
              <button key={x} type="button" disabled={busy || out} onClick={() => void ask(x)} className="rounded-full border border-border px-3.5 py-2 text-left text-sm hover:bg-muted disabled:opacity-60">
                {x}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ol className="flex flex-col gap-3" aria-live="polite">
          {msgs.map((m, i) => (
            <li key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[92%] rounded-3xl px-4 py-3 text-[0.95rem] leading-relaxed sm:max-w-[80%]",
                  m.role === "user" ? "bg-foreground text-background" : m.error ? "bg-muted text-muted-foreground" : "bg-card shadow-soft",
                )}
              >
                <span className="sr-only">{m.role === "user" ? L.you : L.assistant}: </span>
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                ) : (
                  <div className="break-words [&_li]:ml-5 [&_ol]:my-2 [&_ol]:list-decimal [&_p+p]:mt-2 [&_strong]:font-semibold [&_ul]:my-2 [&_ul]:list-disc">
                    <ReactMarkdown remarkPlugins={MD_MATH} components={{ ...MATH_PARTS, a: ({ children }) => <span>{children}</span>, img: () => null }}>{tidyTex(m.text)}</ReactMarkdown>
                  </div>
                )}
                {m.pages && m.pages.length > 0 && (
                  <p className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground">
                    {L.seen}: {m.pages.map(num).join(", ")}
                  </p>
                )}
              </div>
            </li>
          ))}
          {busy && (
            <li className="flex justify-start">
              <div className="animate-pulse rounded-3xl bg-card px-4 py-3 text-sm text-muted-foreground shadow-soft">{L.thinking}</div>
            </li>
          )}
        </ol>
      )}
      <div ref={end} />

      <form onSubmit={submit} className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] rounded-3xl bg-card p-3 shadow-soft md:bottom-4">
        <label htmlFor="pdf-q" className="sr-only">
          {L.placeholder}
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="pdf-q"
            value={text}
            maxLength={QUESTION_MAX}
            rows={2}
            disabled={out}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void ask(text);
              }
            }}
            placeholder={out ? L.errors.quota : L.placeholder}
            className="min-h-11 flex-1 resize-none rounded-2xl border border-border bg-background px-3 py-2.5 text-[0.95rem] outline-none focus:border-foreground disabled:opacity-60"
          />
          <button type="submit" disabled={busy || out || text.trim().length < 2} aria-label={L.ask} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background disabled:opacity-50">
            <SendHorizontal className="size-4" />
          </button>
        </div>
        <div className="mt-2.5 flex flex-col gap-2 px-1 text-xs text-muted-foreground">
          <CreditLine cost={credits.cost} left={remaining} renewsAt={credits.renewsAt} lang={lang} />
          {msgs.length > 0 && (
            <button type="button" onClick={() => setMsgs([])} className="inline-flex items-center gap-1 font-semibold hover:text-foreground">
              <RotateCcw className="size-3" /> {L.clear}
            </button>
          )}
        </div>
      </form>
      <p className="text-xs text-muted-foreground">{L.note}</p>
    </div>
  );
}
