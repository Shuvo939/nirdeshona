"use client";

import { ArrowLeft, ArrowUp, Check, ChevronDown, ChevronRight, History, ImagePlus, LifeBuoy, Loader2, LogIn, Megaphone, Minus, Paperclip, RotateCcw, Send, Sparkles, SquarePen, Trash2, X } from "@/components/icons";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

import { useAccount } from "@/components/account/account-provider";
import { MATH_PARTS, MD_MATH, tidyTex } from "@/components/content/md-math";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { VoiceButton } from "@/components/ui/voice-button";
import { chatTitle, newChatId, type StoredChat } from "@/lib/browser/chat-store";
import { clearGuest, guestChat, keepGuest, readChats, writeChats, type DishaCard, type DishaErrorKey, type DishaMsg, type DishaSource } from "@/lib/browser/disha-store";
import { readPhoto, type Photo } from "@/lib/browser/photo";
import { formatNumber, timeAgo } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { mathMd } from "@/lib/ict/tex";
import { MODES, QUESTION_MAX, type TutorMode } from "@/lib/ict/tutor-rules";
import { cn } from "@/lib/utils";

import { AnswerSay, ChatSay, MyReports } from "./answer-say";
import { DishaFace } from "./disha-face";
import type { DishaAsk } from "./open-sathi";
import { useChat } from "@/components/messages/chat-dock";
import { useStarters } from "./use-starters";

type A = Dict["help"]["agent"];
type Reply = { lang: "bn" | "en"; text: string; cards?: DishaCard[]; suggestions: string[]; handoff?: boolean; login?: boolean; sources?: DishaSource[]; remaining?: number | null; error?: DishaErrorKey; source?: string; ref?: string; receipt?: string };
type Msg = DishaMsg;
type ErrorKey = DishaErrorKey;

const stamp = () => Date.now();

/** A short, natural pause before Disha's reply appears: longer answers take a little longer to "type". */
const typingDelay = (text: string, started: number) => Math.max(0, Math.min(1600, 450 + text.length * 4) - (Date.now() - started));

/** What is on screen, for the greeting and the first suggestions (the server reads the address itself). */
function placeOf(path: string): "ictLesson" | "ict" | "read" | "site" {
  if (/^\/(bn|en)\/ict\/(?!lab|code|challenges|tests|progress)[^/]+\/[^/]+/.test(path)) return "ictLesson";
  if (/^\/(bn|en)\/ict(\/|$)/.test(path)) return "ict";
  if (/\/courses\/[^/]+\/learn\/[^/]+$/.test(path) || document.querySelector('meta[property="og:type"][content="article"]')) return "read";
  return "site";
}

/**
 * Disha, the site's one assistant (POST /api/help/agent): help with the site and one's own account, a
 * study teacher with photos, code and ways of helping, or a chat. The same conversation continues in
 * the chat window, on the messages page and in the course; what it is about follows the page.
 */
export function DishaChat({
  locale,
  labels: L,
  ask,
  onAsked,
  variant = "popup",
  onMinimize,
  onClose,
  className,
}: {
  locale: "bn" | "en";
  labels: A;
  /** Something to ask, from a button on the page; `n` changes for each new one. */
  ask?: (DishaAsk & { n: number }) | null;
  onAsked?: () => void;
  /** "pane": the right side of the messages page (computers). */
  variant?: "popup" | "pane";
  onMinimize?: () => void;
  onClose?: () => void;
  className?: string;
}) {
  const { user, status } = useAccount();
  const userId = user?.id ?? null;
  const path = usePathname() ?? "";
  const [place, setPlace] = useState<ReturnType<typeof placeOf>>("site");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [list, setList] = useState<StoredChat<Msg>[] | null>(null);
  // The list of old conversations is a step inside the chat: a phone's "back" closes it first.
  const chat = useChat();
  const leaveList = useRef<(() => void) | null>(null);
  const openList = (all: StoredChat<Msg>[]) => {
    const close = () => ((leaveList.current = null), setList(null));
    leaveList.current = (variant === "popup" ? chat?.step(close) : null) ?? close;
    setList(all);
  };
  const closeList = () => leaveList.current?.();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<TutorMode>("explain");
  const [modeMenu, setModeMenu] = useState(false);
  const [ctx, setCtx] = useState<DishaAsk | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const log = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const voiceBase = useRef("");
  // The conversation on screen, for an answer that arrives after switching to another one.
  const chatNow = useRef<string | null>(null);
  const course = place === "ict" || place === "ictLesson";
  const W = course ? L.course : L.site;

  useEffect(() => {
    // The next page's own tags are in place a moment after the address changes.
    const t = setTimeout(() => setPlace(placeOf(path)), 60);
    return () => clearTimeout(t);
  }, [path]);

  const keep = useCallback(
    (id: string, all: Msg[]) => {
      const good = all.filter((m) => !(m.from === "agent" && m.error)).slice(-40);
      if (!good.length) return;
      if (!userId) {
        keepGuest(good);
        return;
      }
      const first = good.find((m) => m.from === "user");
      const title = first?.text || (first?.from === "user" && first.pic ? L.photoSent : L.name);
      writeChats(userId, [{ id, title: chatTitle(title), updatedAt: stamp(), msgs: good }, ...readChats(userId).filter((c) => c.id !== id)]);
    },
    [userId, L.photoSent, L.name],
  );
  const show = (id: string, all: Msg[]) => {
    chatNow.current = id;
    setChatId(id);
    setMsgs(all);
    closeList();
    setNote(null);
  };

  // Continue the latest conversation of this device; what a guest wrote goes along when they sign in.
  useEffect(() => {
    if (status !== "ready") return;
    const guest = guestChat();
    let id = newChatId();
    let all: Msg[] = guest;
    if (userId) {
      if (guest.length) {
        keep(id, guest);
        clearGuest();
      } else {
        const last = readChats(userId)[0];
        if (last) {
          id = last.id;
          all = last.msgs;
        }
      }
    }
    chatNow.current = id;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kept in this browser, known only after hydration
    setChatId(id);
    setMsgs(all);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, status]);

  // A question or code handed over by a button on the page, once this chat is ready.
  const asked = useRef(0);
  useEffect(() => {
    if (!chatId || !ask || ask.n === asked.current || busy) return;
    asked.current = ask.n;
    const { n: _n, ...a } = ask;
    void _n;
    queueMicrotask(() => {
      onAsked?.();
      closeList();
      if (a.question && !a.draft) return void send(a.question);
      if (a.mode) setMode(a.mode);
      setCtx(a.code || a.lesson ? a : null);
      if (a.question) setText(a.question);
      box.current?.focus();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask, chatId, busy]);

  useEffect(() => {
    const el = log.current;
    if (el && !list) el.scrollTo({ top: el.scrollHeight, behavior: msgs.length > 2 ? "auto" : "smooth" });
  }, [msgs, busy, list]);
  // The box is as tall as its text, up to a limit.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [text, list]);

  const history = (all: Msg[], n = 8) =>
    all
      .filter((m) => !(m.from === "agent" && m.error))
      .slice(-n)
      .map((m) => ({ role: m.from, text: `${m.from === "user" && m.pic ? "[photo] " : ""}${m.text}`.slice(0, 3000) }));

  async function send(q: string, base?: Msg[]) {
    q = q.trim();
    const code = ctx?.code;
    if (busy || !chatId || (!q && !code && !photo)) return;
    const id = chatId;
    const before = base ?? msgs;
    const seq = Math.max(0, ...before.map((m) => m.id)) + 1;
    const pic = photo;
    const mine: Msg = { id: seq, from: "user", text: q.slice(0, QUESTION_MAX), ...(mode !== "explain" && { mode }), ...(code && { code: true }), ...(pic && { pic: pic.thumb }) };
    const sent = [...before, mine];
    setMsgs(sent);
    keep(id, sent);
    setText("");
    setPhoto(null);
    setNote(null);
    setMode("explain");
    setCtx((c) => (c?.lesson ? { lesson: c.lesson } : null));
    setBusy(true);
    const t0 = Date.now();
    let reply: Msg;
    try {
      const res = await fetch("/api/help/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: mine.text, locale, history: history(before), path: window.location.pathname.slice(0, 400), mode, lesson: ctx?.lesson, code, codeLang: code ? ctx?.lang : undefined, output: code ? ctx?.output?.slice(0, 4000) : undefined, photo: pic?.data }),
      });
      if (!res.ok) throw new Error(res.status === 429 ? "slow" : "connection");
      const r = (await res.json()) as Reply;
      if (r.error) throw new Error(r.error);
      await new Promise((ok) => setTimeout(ok, typingDelay(r.text, t0)));
      if (r.remaining !== undefined) setLeft(r.remaining);
      reply = { id: seq + 1, from: "agent", text: r.text, cards: r.cards, suggestions: r.suggestions, handoff: r.handoff, login: r.login, sources: r.sources, ...(r.ref && r.source !== "smalltalk" && r.source !== "chat" && { ref: r.ref, receipt: r.receipt }) };
    } catch (e) {
      const key = e instanceof Error && e.message in L.errors ? (e.message as ErrorKey) : "connection";
      reply = { id: seq + 1, from: "agent", text: "", error: key };
    }
    setBusy(false);
    keep(id, [...sent, reply]);
    if (chatNow.current === id) setMsgs([...sent, reply]);
    if (window.matchMedia("(min-width: 768px)").matches) box.current?.focus();
  }

  const said = (at: number, v: { said?: 1 | -1; reported?: boolean }) => {
    const all = msgs.map((m) => (m.id === at && m.from === "agent" ? { ...m, ...v } : m));
    setMsgs(all);
    if (chatId) keep(chatId, all);
  };

  const fresh = () => {
    show(newChatId(), []);
    setText("");
    setPhoto(null);
    setCtx(null);
    if (!userId) clearGuest();
    setTimeout(() => box.current?.focus(), 50);
  };
  const removeChat = async (c: StoredChat<Msg>) => {
    if (!userId || !(await confirm({ title: L.removeChat, text: c.title, mode: "forever", confirmLabel: L.remove }))) return;
    const rest = readChats(userId).filter((x) => x.id !== c.id);
    writeChats(userId, rest);
    setList(rest);
    if (c.id === chatId) {
      const id = newChatId();
      chatNow.current = id;
      setChatId(id);
      setMsgs([]);
    }
  };

  const last = msgs[msgs.length - 1];
  const lastQuestion = [...msgs].reverse().find((m) => m.from === "user")?.text ?? "";
  const fixed = place === "ictLesson" ? L.course.lessonStarters : place === "ict" ? L.course.starters : place === "read" ? L.readStarters : L.site.starters;
  const start = useStarters(status !== "loading" && msgs.length === 0, path, locale, userId, fixed);
  const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";
  const chip = "rounded-full border border-border bg-background px-3.5 py-1.5 text-left text-sm font-medium transition hover:bg-muted";

  return (
    <div className={cn("@container flex min-h-0 flex-col bg-card", "h-full w-full", variant === "pane" && "overflow-hidden rounded-3xl shadow-soft", className)}>
      {/* Who you're talking to */}
      <div className={cn("flex items-center border-b border-border", variant === "popup" ? "gap-1.5 px-1.5 py-1.5 pl-3" : "gap-2.5 px-3 py-2.5 sm:px-4")}>
        <DishaFace className={variant === "popup" ? "size-9 max-sm:size-10" : "size-10"} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold leading-tight">{L.name}</p>
          <p className="truncate text-xs text-muted-foreground">{L.role}</p>
        </div>
        {user && (
          <button type="button" onClick={() => (list ? closeList() : openList(readChats(user.id)))} aria-pressed={!!list} title={L.history} aria-label={L.history} className={cn(iconBtn, list && "bg-muted text-foreground")}>
            <History className="size-4" />
          </button>
        )}
        {(msgs.length > 0 || list) && (
          <button type="button" onClick={fresh} title={L.newChat} aria-label={L.newChat} className={iconBtn}>
            <SquarePen className="size-4" />
          </button>
        )}
        {onMinimize && (
          <button type="button" onClick={onMinimize} title={L.minimize} aria-label={L.minimize} className={iconBtn}>
            <Minus className="size-4" />
          </button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} title={L.close} aria-label={L.close} className={iconBtn}>
            <X className="size-4" />
          </button>
        )}
      </div>

      {list ? (
        <div className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
          <p className="flex items-center gap-1 text-sm font-bold">
            <button type="button" onClick={closeList} aria-label={L.back} className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-muted">
              <ArrowLeft className="size-4.5" />
            </button>
            {L.history}
          </p>
          {list.length === 0 ? (
            <p className="mt-2 rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">{L.noHistory}</p>
          ) : (
            <ul className="mt-1 divide-y divide-border">
              {list.map((c) => (
                <li key={c.id} className="flex items-center gap-1">
                  <button type="button" onClick={() => show(c.id, c.msgs)} aria-current={c.id === chatId || undefined} className="min-w-0 flex-1 py-3 text-left">
                    <span className={cn("block truncate text-[15px]", c.id === chatId ? "font-bold" : "font-medium")}>{c.title}</span>
                    <span className="block text-xs text-muted-foreground">{timeAgo(new Date(c.updatedAt), locale)}</span>
                  </button>
                  <button type="button" onClick={() => void removeChat(c)} aria-label={`${L.remove}: ${c.title}`} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-danger">
                    <Trash2 className="size-4.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <MyReports locale={locale} onAsk={(q) => (closeList(), void send(q))} />
          <p className="mt-4 text-xs text-muted-foreground">{L.kept}</p>
        </div>
      ) : (
        <>
          <div ref={log} role="log" aria-live="polite" aria-label={L.name} className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4">
            <ul className={cn("flex flex-col gap-3", variant !== "popup" && "mx-auto max-w-3xl")}>
              {msgs.length === 0 && start?.notice && (
                <li className="flex items-start gap-2 rounded-2xl border border-border px-3.5 py-2.5 text-sm">
                  <Megaphone className="mt-0.5 size-4 shrink-0" />
                  {start.notice.href ? (
                    <Link href={start.notice.href} className="font-semibold underline underline-offset-2">
                      {start.notice.text}
                    </Link>
                  ) : (
                    <span className="font-medium">{start.notice.text}</span>
                  )}
                </li>
              )}
              {msgs.length === 0 && (
                <AgentBubble text={start?.closed?.text ?? start?.hello ?? (user ? W.introUser.replace("{name}", user.name.split(" ")[0]) : W.intro)}>
                  {start?.closed?.why === "guest" && (
                    <Link href={`/${locale}/login?next=${encodeURIComponent(path)}`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      <LogIn className="size-4" /> {L.login}
                    </Link>
                  )}
                  {start?.closed?.why === "off" && <Handoff locale={locale} labels={L} question="" transcript={[]} signedIn={!!user} />}
                </AgentBubble>
              )}
              {msgs.map((m, at) =>
                m.from === "user" ? (
                  <li key={m.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-primary px-4 py-2.5 text-[15px] text-primary-foreground">
                      {/* eslint-disable-next-line @next/next/no-img-element -- a data: thumbnail kept on this device */}
                      {m.pic && <img src={m.pic} alt={L.photoSent} className="mb-2 max-h-48 rounded-xl" />}
                      {m.mode && <p className="text-xs font-bold opacity-75">{L.modes[m.mode]}</p>}
                      {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                      {m.code && (
                        <p className="mt-1 flex items-center gap-1 text-xs opacity-75">
                          <Paperclip className="size-3.5" /> {L.withCode}
                        </p>
                      )}
                    </div>
                  </li>
                ) : (
                  <AgentBubble
                    key={m.id}
                    text={m.error ? L.errors[m.error] : m.text}
                    failed={!!m.error}
                    onRetry={m.error && !["quota", "exam", "pro"].includes(m.error) && m.id === last?.id ? () => void send(lastQuestion, msgs.slice(0, -2)) : undefined}
                    retry={L.retry}
                  >
                    {(m.error === "pro" || m.error === "quota") && (
                      <Link href={m.error === "pro" ? `/${locale}/courses/hsc-ict` : `/${locale}/pricing?back=${encodeURIComponent(window.location.pathname)}#packs`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                        <Sparkles className="size-4" /> {L.plans}
                      </Link>
                    )}
                    {m.cards && m.cards.length > 0 && (
                      <ul className="mt-2 flex flex-col gap-1.5">
                        {m.cards.map((c) => (
                          <li key={c.href + c.title}>
                            <Link href={c.href} className="flex items-center gap-3 rounded-2xl border border-border bg-background px-3.5 py-2.5 transition hover:bg-muted">
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold">{c.title}</span>
                                {c.sub && <span className="block truncate text-xs text-muted-foreground">{c.sub}</span>}
                              </span>
                              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    {m.sources && m.sources.length > 0 && (
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-xs text-muted-foreground">
                        <span className="font-semibold">{L.sources}</span>
                        {m.sources.map((s) => (
                          <Link key={s.path} href={s.path} className="underline underline-offset-2 hover:text-foreground">
                            {s.title}
                          </Link>
                        ))}
                      </p>
                    )}
                    {m.login && !user && (
                      <Link href={`/${locale}/login?next=${encodeURIComponent(path)}`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                        <LogIn className="size-4" /> {L.login}
                      </Link>
                    )}
                    {m.ref && !m.error && (
                      <AnswerSay
                        locale={locale}
                        answer={{ ref: m.ref, receipt: m.receipt, text: m.text, said: m.said, reported: m.reported }}
                        question={msgs[at - 1]?.text ?? ""}
                        before={history(msgs.slice(0, Math.max(0, at - 1)), 4).map((h) => ({ ...h, text: h.text.slice(0, 1500) }))}
                        signedIn={!!user}
                        onSaid={(v) => said(m.id, v)}
                      />
                    )}
                    {m.handoff && m.id === last?.id && <Handoff locale={locale} labels={L} question={lastQuestion} transcript={history(msgs, 12).map((h) => ({ ...h, text: h.text.slice(0, 1500) }))} signedIn={!!user} />}
                  </AgentBubble>
                ),
              )}
              {busy && (
                <li className="flex items-end gap-2" aria-label={L.typing}>
                  <DishaFace className="size-8" dot={false} />
                  <span className="flex items-center gap-1 rounded-3xl rounded-bl-lg bg-muted px-4 py-3.5">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="size-2 animate-bounce rounded-full bg-muted-foreground/60 motion-reduce:animate-none" style={{ animationDelay: `${i * 140}ms` }} />
                    ))}
                  </span>
                </li>
              )}
            </ul>
          </div>

          <div className={cn("w-full shrink-0 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]", variant !== "popup" && "mx-auto max-w-3xl")}>
            {!busy && <ChatSay locale={locale} reply={last?.from === "agent" ? last.ref : undefined} questions={msgs.filter((m) => m.from === "user").length} />}
            {/* First questions, or the ones that follow on from the last answer. */}
            {!busy && msgs.length === 0 && (
              <div className="flex flex-wrap gap-2 pb-2.5">
                {!start && [36, 28, 44].map((w) => <span key={w} aria-hidden className="h-8.5 animate-pulse rounded-full bg-muted motion-reduce:animate-none" style={{ width: `${w / 4}rem` }} />)}
                {start?.starters.map((s) => (
                  <button key={s} type="button" onClick={() => void send(s)} className={chip}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {!busy && last?.from === "agent" && !last.error && (last.suggestions?.length ?? 0) > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-2.5 [scrollbar-width:none]">
                {last.suggestions!.map((s) => (
                  <button key={s} type="button" onClick={() => void send(s)} className={cn(chip, "shrink-0")}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {ctx?.code && (
              <p className="mb-2 flex items-center gap-1.5 rounded-xl bg-muted px-2.5 py-1.5 text-xs">
                <Paperclip className="size-3.5" /> <span className="flex-1">{L.withCode}</span>
                <button type="button" onClick={() => setCtx(null)} aria-label={L.remove} className="rounded-full p-0.5 hover:bg-background">
                  <X className="size-3.5" />
                </button>
              </p>
            )}
            <form
              className="rounded-[1.6rem] border border-border bg-card p-1.5 shadow-[0_2px_14px_rgb(0_0_0/0.06)] focus-within:border-foreground/25"
              onSubmit={(e) => {
                e.preventDefault();
                void send(text);
              }}
            >
              {photo && (
                <div className="flex items-center gap-3 p-1.5">
                  <span className="relative shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a data: thumbnail */}
                    <img src={photo.thumb} alt={L.photoSent} className="size-16 rounded-xl object-cover" />
                    <button type="button" onClick={() => setPhoto(null)} aria-label={`${L.remove}: ${L.photoSent}`} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border-2 border-card bg-foreground text-background">
                      <X className="size-3.5" />
                    </button>
                  </span>
                  <p className="text-xs leading-snug text-muted-foreground">{L.photoTip}</p>
                </div>
              )}
              <textarea
                ref={box}
                value={text}
                rows={1}
                maxLength={QUESTION_MAX}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send(text);
                  }
                }}
                placeholder={W.ph}
                aria-label={W.ph}
                className="block max-h-36 min-h-10 w-full resize-none bg-transparent px-2.5 py-1.5 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground"
              />
              <div className="flex items-center gap-1.5">
                {user && (
                  <>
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
                    <button type="button" onClick={() => file.current?.click()} aria-label={L.photo} title={L.photo} className="grid size-9 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-muted/70 active:scale-95">
                      <ImagePlus className="size-[18px]" />
                    </button>
                    <div className="relative min-w-0">
                      <button type="button" onClick={() => setModeMenu((v) => !v)} aria-haspopup="menu" aria-expanded={modeMenu} aria-label={L.howHelp} title={L.howHelp} className="inline-flex h-9 max-w-full items-center gap-1 rounded-full bg-muted px-3 text-[13px] font-semibold transition hover:bg-muted/70">
                        <span className="truncate">{L.modes[mode]}</span> <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                      </button>
                      {modeMenu && (
                        <>
                          <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setModeMenu(false)} />
                          <ul role="menu" className="animate-menu-in absolute bottom-full left-0 z-20 mb-2 min-w-48 rounded-2xl border border-border bg-card p-1.5 shadow-float">
                            {MODES.map((m) => (
                              <li key={m}>
                                <button type="button" role="menuitemradio" aria-checked={m === mode} onClick={() => (setMode(m), setModeMenu(false), box.current?.focus())} className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm", m === mode ? "bg-muted font-bold" : "hover:bg-muted/60")}>
                                  {L.modes[m]} {m === mode && <Check className="size-4" />}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  </>
                )}
                <VoiceButton
                  className="ml-auto size-9 shrink-0 rounded-full bg-muted"
                  label={L.voice}
                  onStart={() => (voiceBase.current = text.trim())}
                  onText={(t) => setText(voiceBase.current ? `${voiceBase.current} ${t}` : t)}
                  onError={(code) => setNote(!code ? null : code === "not-allowed" || code === "service-not-allowed" ? L.voiceDenied : code === "no-speech" ? L.voiceNoSpeech : L.voiceFailed)}
                />
                <button type="submit" disabled={busy || !chatId || (!text.trim() && !photo && !ctx?.code)} aria-label={L.send} className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition active:scale-95 disabled:opacity-35">
                  {busy ? <Loader2 className="size-[18px] animate-spin" /> : <ArrowUp className="size-5" />}
                </button>
              </div>
            </form>
            {note && (
              <p role="status" className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-center text-xs">
                {note}
              </p>
            )}
            <p className="mt-1.5 text-center text-[11px] leading-snug text-muted-foreground">
              {L.note}
              {left !== null && ` ${L.remaining.replace("{n}", formatNumber(left, locale))}`}
            </p>
          </div>
        </>
      )}
      {dialog}
    </div>
  );
}

function AgentBubble({ text, failed, onRetry, retry, children }: { text: string; failed?: boolean; onRetry?: () => void; retry?: string; children?: React.ReactNode }) {
  return (
    <li className="flex items-end gap-2">
      {/* In a chat window or on a phone the width goes to the answer. */}
      <DishaFace className="hidden size-8 @xl:grid" dot={false} />
      <div className="min-w-0 max-w-[92%]">
        <div className={cn("rounded-3xl rounded-bl-lg px-4 py-2.5 text-[15px] leading-relaxed", failed ? "bg-danger-soft text-danger" : "bg-muted")}>
          <div className="chat-md break-words [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-[#0f1115] [&_pre]:p-3 [&_pre]:text-[13px] [&_pre]:text-[#e6e6e6] [&_table]:my-2 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:py-1">
            <ReactMarkdown
              remarkPlugins={MD_MATH}
              components={{
                ...MATH_PARTS,
                img: () => null,
                a: ({ href, children: c }) =>
                  href?.startsWith("/") ? (
                    <Link href={href} className="font-semibold underline underline-offset-2">
                      {c}
                    </Link>
                  ) : (
                    <a href={href} target="_blank" rel="noreferrer noopener" className="font-semibold underline underline-offset-2">
                      {c}
                    </a>
                  ),
                ul: ({ children: c }) => <ul className="my-1.5 list-disc space-y-1 pl-5">{c}</ul>,
                ol: ({ children: c }) => <ol className="my-1.5 list-decimal space-y-1 pl-5">{c}</ol>,
                p: ({ children: c }) => <p className="my-1.5 first:mt-0 last:mb-0">{c}</p>,
              }}
            >
              {mathMd(tidyTex(text))}
            </ReactMarkdown>
          </div>
          {onRetry && (
            <button type="button" onClick={onRetry} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-2">
              <RotateCcw className="size-3.5" /> {retry}
            </button>
          )}
        </div>
        {children}
      </div>
    </li>
  );
}

function Handoff({ locale, labels: L, question, transcript, signedIn }: { locale: string; labels: A; question: string; transcript: { role: "user" | "agent"; text: string }[]; signedIn: boolean }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  if (state === "sent")
    return (
      <p className="mt-2 flex items-start gap-2 rounded-2xl bg-success-soft px-3.5 py-2.5 text-sm text-success">
        <LifeBuoy className="mt-0.5 size-4 shrink-0" /> {L.sent}
      </p>
    );
  return (
    <form
      className="mt-2 flex flex-col gap-2 rounded-2xl border border-border bg-background p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setState("busy");
        const res = await fetch("/api/help/ticket", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: f.get("name") || undefined, email: f.get("email") || undefined, message: String(f.get("message") ?? ""), transcript }),
        }).catch(() => null);
        setState(res?.ok ? "sent" : "error");
      }}
    >
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <LifeBuoy className="size-4" /> {L.handoffTitle}
      </p>
      {!signedIn && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input name="name" required minLength={2} maxLength={80} placeholder={L.name2} aria-label={L.name2} autoComplete="name" className="h-10 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
          <input name="email" type="email" required maxLength={160} placeholder={L.email} aria-label={L.email} autoComplete="email" className="h-10 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
        </div>
      )}
      <textarea name="message" required minLength={10} maxLength={2000} rows={3} defaultValue={question} placeholder={L.describe} aria-label={L.describe} lang={locale} className="resize-none rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
      {state === "error" && <p className="text-xs text-danger">{L.ticketFailed}</p>}
      <button type="submit" disabled={state === "busy"} className="inline-flex items-center justify-center gap-1.5 self-end rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
        {state === "busy" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {L.sendTicket}
      </button>
    </form>
  );
}
