"use client";

import { BookOpen, ImagePlus, SendHorizontal, Sparkles, X } from "@/components/icons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";

import { MATH_PARTS, MD_MATH, tidyTex } from "@/components/content/md-math";
import Link from "@/components/ui/link";
import { chatTitle, loadChats, newChatId, saveChats, type StoredChat } from "@/lib/browser/chat-store";
import { readPhoto, type Photo } from "@/lib/browser/photo";
import { QUESTION_MAX } from "@/lib/ict/tutor-rules";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { ChatsMenu } from "./chats-menu";
import { UsageMeter, type Usage } from "./usage-meter";

type L = Dict["study"]["tutor"];
type Source = { title: string; path: string };
type Msg = { role: "user" | "tutor"; text: string; sources?: Source[]; error?: boolean; /** Thumbnail of a sent photo. */ pic?: string };
type Reply = { ok: true; answer: string; sources: Source[]; remaining: number | null } | { ok: false; error: keyof L["errors"]; remaining?: number | null };

const STORE = "nd.study.tutor.v2";
const KEEP = 12;
const BUDGET = 400_000;
const MAX_LEN = QUESTION_MAX;

/**
 * The AI tutor chat. Conversations are kept on this device for this account (lib/browser/chat-store:
 * the last 12, earlier ones from the "Earlier chats" menu) and the last few turns go to the server
 * with each question so follow-ups work; the server stores none of it.
 */
export function TutorChat({
  L,
  lang,
  userId,
  usage,
  U,
  C,
}: {
  L: L;
  lang: "bn" | "en";
  userId: string;
  usage: Usage;
  U: Dict["study"]["usage"];
  C: Dict["study"]["chats"];
}) {
  const initialRemaining = usage.remaining;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const [remaining, setRemaining] = useState(initialRemaining);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  // As tall as its text while typing, small again once sent.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 180)}px`;
  }, [text]);
  // Open the latest conversation (if any) after hydration.
  useEffect(() => {
    const last = loadChats<Msg, undefined>(STORE, userId)[0];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore this device's conversation after hydration
    setChatId(last?.id ?? newChatId());
    if (last) setMsgs(last.msgs);
  }, [userId]);
  // Keep the current conversation on this device whenever it changes.
  useEffect(() => {
    if (!chatId) return;
    const keep = msgs.filter((m) => !m.error).slice(-30);
    if (keep.length) {
      const all = loadChats<Msg, undefined>(STORE, userId).filter((c) => c.id !== chatId);
      const first = keep.find((m) => m.role === "user")?.text ?? "";
      const mine: StoredChat<Msg> = { id: chatId, title: chatTitle(first), updatedAt: Date.now(), msgs: keep };
      saveChats(STORE, userId, [mine, ...all], KEEP, BUDGET);
    }
    if (msgs.length) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, chatId, userId]);

  const pick = (id: string) => {
    const c = loadChats<Msg, undefined>(STORE, userId).find((x) => x.id === id);
    if (!c) return;
    setChatId(c.id);
    setMsgs(c.msgs);
  };
  const fresh = () => {
    setChatId(newChatId());
    setMsgs([]);
    setText("");
    box.current?.focus();
  };
  const remove = (id: string) => {
    saveChats(STORE, userId, loadChats<Msg, undefined>(STORE, userId).filter((c) => c.id !== id), KEEP, BUDGET);
    if (id === chatId) fresh();
  };

  async function ask(question: string) {
    const q = question.trim();
    if ((q.length < 2 && !photo) || busy) return;
    const pic = photo;
    const history = msgs.filter((m) => !m.error).map((m) => ({ role: m.role, text: m.text })).slice(-12);
    setMsgs((m) => [...m, { role: "user", text: q || L.photoSent, ...(pic && { pic: pic.thumb }) }]);
    setText("");
    setPhoto(null);
    setNote(null);
    setBusy(true);
    try {
      const res = await fetch("/api/study/tutor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, lang, history, photo: pic?.data }) });
      if (res.status === 429 && !res.headers.get("content-type")?.includes("json")) throw new Error("slow");
      const r = (await res.json().catch(() => ({ ok: false, error: res.status === 429 ? "slow" : "unavailable" }))) as Reply | { error: string };
      if ("ok" in r && r.ok) {
        setMsgs((m) => [...m, { role: "tutor", text: r.answer, sources: r.sources }]);
        setRemaining(r.remaining);
      } else {
        const code = ("error" in r && r.error in L.errors ? r.error : res.status === 429 ? "slow" : "unavailable") as keyof L["errors"];
        if (code === "quota") setRemaining(0);
        setMsgs((m) => [...m, { role: "tutor", text: L.errors[code], error: true }]);
      }
    } catch (err) {
      const code = err instanceof Error && err.message === "slow" ? "slow" : "unavailable";
      setMsgs((m) => [...m, { role: "tutor", text: L.errors[code], error: true }]);
    } finally {
      setBusy(false);
      box.current?.focus();
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(text);
  }

  const out = remaining === 0;

  return (
    <div className="flex flex-col gap-4">
      <ChatsMenu
        load={() => loadChats<Msg, undefined>(STORE, userId).map((c) => ({ id: c.id, title: c.title, updatedAt: c.updatedAt }))}
        current={chatId}
        onPick={pick}
        onNew={fresh}
        onRemove={remove}
        C={C}
        lang={lang}
        canNew={msgs.length > 0}
      />
      {msgs.length === 0 ? (
        <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4 text-accent" /> {L.try}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {L.examples.map((x) => (
              <button
                key={x}
                type="button"
                disabled={busy || out}
                onClick={() => void ask(x)}
                className="rounded-full border border-border px-3.5 py-2 text-left text-sm hover:bg-muted disabled:opacity-60"
              >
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
                  m.role === "user" ? "bg-go/12 text-foreground dark:bg-go/35" : m.error ? "bg-muted text-muted-foreground" : "bg-card shadow-soft",
                )}
              >
                <span className="sr-only">{m.role === "user" ? L.you : L.tutor}: </span>
                {/* eslint-disable-next-line @next/next/no-img-element -- a data: thumbnail kept on this device */}
                {m.pic && <img src={m.pic} alt={L.photoSent} className="mb-2 max-h-48 rounded-xl" />}
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                ) : (
                  <div className="prose-chat break-words [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:my-2 [&_p+p]:mt-2 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:my-2">
                    <ReactMarkdown
                      remarkPlugins={MD_MATH}
                      components={{
                        ...MATH_PARTS,
                        // Only links to this site are links; anything else stays plain text.
                        a: ({ href, children }) =>
                          href?.startsWith("/") && !href.startsWith("//") ? (
                            <Link href={href} className="font-semibold underline underline-offset-2">
                              {children}
                            </Link>
                          ) : (
                            <span>{children}</span>
                          ),
                        img: () => null,
                      }}
                    >
                      {tidyTex(m.text)}
                    </ReactMarkdown>
                  </div>
                )}
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-3 border-t border-border pt-2">
                    <p className="text-xs font-semibold text-muted-foreground">{L.sources}</p>
                    <ul className="mt-1 flex flex-col gap-1">
                      {m.sources.map((s) => (
                        <li key={s.path}>
                          <Link href={s.path} className="inline-flex items-start gap-1.5 text-sm font-semibold underline-offset-2 hover:underline">
                            <BookOpen className="mt-0.5 size-3.5 shrink-0" /> {s.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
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
        <label htmlFor="tutor-q" className="sr-only">
          {L.placeholder}
        </label>
        {photo && (
          <div className="mb-2 flex items-center gap-3">
            <span className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- a data: thumbnail */}
              <img src={photo.thumb} alt={L.photoSent} className="size-16 rounded-xl object-cover" />
              <button type="button" onClick={() => setPhoto(null)} aria-label={`${L.photoSent} ×`} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border-2 border-card bg-foreground text-background">
                <X className="size-3.5" />
              </button>
            </span>
            <p className="text-xs leading-snug text-muted-foreground">{L.photoTip}</p>
          </div>
        )}
        {note && <p role="status" className="mb-2 rounded-xl bg-danger-soft px-3 py-2 text-xs">{note}</p>}
        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const p = await readPhoto(f);
            setNote(p ? null : L.photoBad);
            if (p) setPhoto(p);
          }}
        />
        <div className="flex items-end gap-2">
          <button type="button" disabled={out} onClick={() => file.current?.click()} aria-label={L.photo} title={L.photo} className="grid size-11 shrink-0 place-items-center rounded-full bg-muted disabled:opacity-50">
            <ImagePlus className="size-5" />
          </button>
          <textarea
            id="tutor-q"
            ref={box}
            value={text}
            maxLength={MAX_LEN}
            rows={1}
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
          <button
            type="submit"
            disabled={busy || out || (text.trim().length < 2 && !photo)}
            aria-label={L.ask}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background disabled:opacity-50"
          >
            <SendHorizontal className="size-4" />
          </button>
        </div>
        <UsageMeter usage={usage} remaining={remaining} L={U} lang={lang} className="mt-2.5 px-1" />
      </form>
      <p className="text-xs text-muted-foreground">{L.note}</p>
    </div>
  );
}
