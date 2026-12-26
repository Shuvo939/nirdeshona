"use client";

import { useIctMe } from "@/components/ict/me";
import { ProWall } from "@/components/ict/pro-gate";
import type { Locale } from "@/lib/i18n/config";

import { ArrowLeft, ArrowUp, Check, ChevronDown, GraduationCap, History, ImagePlus, Loader2, Paperclip, PictureInPicture2, SquarePen, Trash2, X } from "@/components/icons";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { pinBubble } from "./bubbles";
import ReactMarkdown from "react-markdown";

import { MATH_PARTS, MD_MATH, tidyTex } from "@/components/content/md-math";
import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import { useConfirm } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { VoiceButton } from "@/components/ui/voice-button";
import { chatTitle, loadChats, newChatId, saveChats, type StoredChat } from "@/lib/browser/chat-store";
import { readPhoto, type Photo } from "@/lib/browser/photo";
import { formatNumber, timeAgo } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { mathMd } from "@/lib/ict/tex";
import { HISTORY_TURNS, QUESTION_MAX, type TutorMode } from "@/lib/ict/tutor-rules";
import { TutorIcon } from "./course-icons";
import { cn } from "@/lib/utils";

type Ask = { mode?: TutorMode; question?: string; code?: string; lang?: string; output?: string; lesson?: string };
const EVENT = "nd:ict-tutor";

/** Opens the tutor from anywhere in the course (a lesson, a runner, a lab). */
export function askTutor(a: Ask) {
  window.dispatchEvent(new CustomEvent<Ask>(EVENT, { detail: a }));
}

/** One bubble. `pic` is the small thumbnail of a sent photo (the photo itself is kept nowhere). */
type Msg = { who: "me" | "ai"; text: string; mode?: TutorMode; code?: boolean; pic?: string; err?: boolean };
/* Conversations live in this browser only, per account: the last 20, within a size budget. */
const STORE = "nd.ict.tutor.v1";
const KEEP = 20;
const BUDGET = 700_000;

const MODES: TutorMode[] = ["explain", "mistake", "hint", "code", "example", "steps", "test"];

/** A button that opens the tutor (no floating bubble — the site's chat bubble already sits there). */
export function TutorButton({ label, lesson, className, labelClass }: { label: string; lesson?: string; className?: string; labelClass?: string }) {
  return (
    <button type="button" onClick={() => askTutor({ lesson })} aria-label={label} title={label} className={cn("inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition active:scale-95", className)}>
      <GraduationCap className="size-4" /> <span className={labelClass}>{label}</span>
    </button>
  );
}

const stamp = () => Date.now();

/** The HSC ICT tutor: a side panel on computers, a full sheet on phones. Mounted once by the course layout. */
export function TutorPanel({ locale, L, lesson: pageLesson }: { locale: string; L: IctLabels; lesson?: string }) {
  const T = L.tutorPanel;
  const bubbleLabel = L.shell.bubble;
  // Voice typing adds to what was already written when the mic was tapped (not to each partial result).
  const voiceBase = useRef("");
  const { user } = useAccount();
  const { toolLocked } = useIctMe();
  const locked = toolLocked("tutor");
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<TutorMode>("explain");
  const [modeMenu, setModeMenu] = useState(false);
  const [voiceErr, setVoiceErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [ctx, setCtx] = useState<Ask | null>(null);
  const [picked, setLesson] = useState<string | undefined>(undefined);
  const lesson = picked ?? pageLesson;
  const [turns, setTurns] = useState<Msg[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [list, setList] = useState<StoredChat<Msg>[] | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [confirm, dialog] = useConfirm(locale as Locale);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  // The conversation on screen, for an answer that arrives after switching to another one.
  const chatNow = useRef<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    const on = (e: Event) => {
      const a = (e as CustomEvent<Ask>).detail ?? {};
      setOpen(true);
      setList(null);
      if (a.mode) setMode(a.mode);
      if (a.lesson) setLesson(a.lesson);
      setCtx(a.code ? a : null);
      if (a.question) setQ(a.question);
      else if (a.code) setQ("");
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  // A reload or another page continues the latest conversation of this device.
  useEffect(() => {
    if (!userId) return;
    const last = loadChats<Msg, undefined>(STORE, userId)[0];
    const id = last?.id ?? newChatId();
    chatNow.current = id;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kept in this browser, known only after hydration
    setChatId(id);
    setTurns(last?.msgs ?? []);
  }, [userId]);
  useEffect(() => {
    const el = scroller.current;
    if (el && !list) el.scrollTop = el.scrollHeight;
  }, [turns, busy, open, list]);
  // The box is as tall as its text (up to a limit): it grows while typing and shrinks again once sent.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [q, open, list]);

  /** Writes one conversation to this browser. */
  const keep = (id: string, msgs: Msg[]) => {
    if (!userId) return;
    const good = msgs.filter((m) => !m.err).slice(-40);
    if (!good.length) return;
    const first = good.find((m) => m.who === "me");
    const rest = loadChats<Msg, undefined>(STORE, userId).filter((c) => c.id !== id);
    saveChats(STORE, userId, [{ id, title: chatTitle(first?.text || (first?.pic ? T.photoSent : first?.mode ? T.modes[first.mode] : T.title)), updatedAt: stamp(), msgs: good }, ...rest], KEEP, BUDGET);
  };
  const show = (id: string, msgs: Msg[]) => {
    chatNow.current = id;
    setChatId(id);
    setTurns(msgs);
    setList(null);
    setNote(null);
  };
  const fresh = () => {
    show(newChatId(), []);
    setQ("");
    setPhoto(null);
    setCtx(null);
    setTimeout(() => box.current?.focus(), 50);
  };
  const removeChat = async (c: StoredChat<Msg>) => {
    if (!userId || !(await confirm({ title: T.removeChat, text: c.title, mode: "forever", confirmLabel: T.remove }))) return;
    const rest = loadChats<Msg, undefined>(STORE, userId).filter((x) => x.id !== c.id);
    saveChats(STORE, userId, rest, KEEP, BUDGET);
    setList(rest);
    if (c.id === chatId) {
      const id = newChatId();
      chatNow.current = id;
      setChatId(id);
      setTurns([]);
    }
  };

  const send = async (ready?: string) => {
    const question = (ready ?? q).trim();
    if (busy || !chatId || (!question && !ctx?.code && !photo)) return;
    const id = chatId;
    const pic = photo;
    const sent: Msg[] = [...turns, { who: "me", text: question, mode, ...(ctx?.code && { code: true }), ...(pic && { pic: pic.thumb }) }];
    const history = turns
      .filter((t) => !t.err)
      .slice(-HISTORY_TURNS)
      .map((t) => ({ who: t.who, text: `${t.pic ? "[photo] " : ""}${t.text}`.slice(0, 6000) }));
    setTurns(sent);
    keep(id, sent);
    setQ("");
    setPhoto(null);
    setNote(null);
    setBusy(true);
    const res = await fetch("/api/ict/tutor", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, question, lesson, code: ctx?.code, lang: ctx?.lang, output: ctx?.output, history, photo: pic?.data }),
    }).catch(() => null);
    const j = (await res?.json().catch(() => null)) as { ok?: boolean; answer?: string; error?: keyof typeof T.errors; remaining?: number | null } | null;
    setBusy(false);
    const reply: Msg = j?.ok && j.answer ? { who: "ai", text: j.answer } : { who: "ai", err: true, text: T.errors[j?.error && j.error in T.errors ? j.error : "unavailable"] };
    if (!reply.err) {
      setLeft(j?.remaining ?? null);
      keep(id, [...sent, reply]);
    }
    if (chatNow.current === id) setTurns([...sent, reply]);
  };

  const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";

  return (
    <>
      <Overlay open={open} onClose={() => setOpen(false)} side="right" title={
          <span className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-background">
              <TutorIcon className="size-5" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-base font-bold">{T.title}</span>
              <span className="block truncate text-xs font-medium text-muted-foreground">{T.brand}</span>
            </span>
            <span className="ml-auto flex items-center">
              {user && !locked && (
                <>
                  <button type="button" onClick={() => setList((l) => (l ? null : loadChats<Msg, undefined>(STORE, user.id)))} aria-pressed={!!list} aria-label={T.history} title={T.history} className={cn(iconBtn, list && "bg-muted text-foreground")}>
                    <History className="size-5" />
                  </button>
                  <button type="button" onClick={fresh} aria-label={T.newChat} title={T.newChat} className={iconBtn}>
                    <SquarePen className="size-5" />
                  </button>
                </>
              )}
              <button type="button" onClick={() => (pinBubble("tutor"), setOpen(false))} aria-label={bubbleLabel} title={bubbleLabel} className={iconBtn}>
                <PictureInPicture2 className="size-5" />
              </button>
            </span>
          </span>
        }
        closeLabel="×" className="max-sm:w-full max-sm:max-w-none" bodyClassName="flex flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <div ref={scroller} className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pt-4">
            {locked ? (
              <ProWall locale={locale as Locale} signedIn={!!user} compact />
            ) : !user ? (
              <div className="rounded-2xl bg-muted/60 p-4 text-sm">
                {T.login}{" "}
                <Link href={`/${locale}/login?next=${encodeURIComponent(typeof location === "undefined" ? `/${locale}/ict` : location.pathname)}`} className="font-semibold underline">
                  {L.login}
                </Link>
              </div>
            ) : list ? (
              <div className="pb-4">
                <button type="button" onClick={fresh} className="flex h-12 w-full items-center gap-2.5 rounded-2xl bg-muted px-4 text-sm font-semibold transition active:scale-[0.99]">
                  <SquarePen className="size-5" /> {T.newChat}
                </button>
                <p className="mt-5 flex items-center gap-1 text-sm font-bold">
                  <button type="button" onClick={() => setList(null)} aria-label={T.title} className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-muted">
                    <ArrowLeft className="size-4.5" />
                  </button>
                  {T.history}
                </p>
                {list.length === 0 ? (
                  <p className="mt-2 rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">{T.noHistory}</p>
                ) : (
                  <ul className="mt-1 divide-y divide-border">
                    {list.map((c) => (
                      <li key={c.id} className="flex items-center gap-1">
                        <button type="button" onClick={() => show(c.id, c.msgs)} aria-current={c.id === chatId || undefined} className="min-w-0 flex-1 py-3 text-left">
                          <span className={cn("block truncate text-[15px]", c.id === chatId ? "font-bold" : "font-medium")}>{c.title}</span>
                          <span className="block text-xs text-muted-foreground">{timeAgo(new Date(c.updatedAt), locale as Locale)}</span>
                        </button>
                        <button type="button" onClick={() => void removeChat(c)} aria-label={`${T.remove}: ${c.title}`} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-danger">
                          <Trash2 className="size-4.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 text-xs text-muted-foreground">{T.kept}</p>
              </div>
            ) : turns.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center gap-4 pb-6 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-muted">
                  <TutorIcon className="size-7" />
                </span>
                <div>
                  <p className="text-lg font-bold">{T.hello}</p>
                  <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-muted-foreground">{T.helloText}</p>
                </div>
                <ul className="flex w-full max-w-sm flex-col gap-2">
                  {T.starters.slice(lesson ? 0 : 1).map((x) => (
                    <li key={x}>
                      <button type="button" onClick={() => void send(x)} className="w-full rounded-2xl border border-border px-4 py-3 text-left text-sm font-medium transition hover:bg-muted active:scale-[0.99]">
                        {x}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ul className="flex flex-col gap-3 pb-3">
                {turns.map((t, i) =>
                  t.who === "me" ? (
                    <li key={i} className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-go/12 px-3.5 py-2.5 text-[15px] leading-relaxed text-foreground dark:bg-go/35">
                      {/* eslint-disable-next-line @next/next/no-img-element -- a data: thumbnail kept on this device */}
                      {t.pic && <img src={t.pic} alt={T.photoSent} className="mb-2 max-h-48 rounded-xl" />}
                      {t.mode && t.mode !== "explain" && <p className="text-xs font-bold text-muted-foreground">{T.modes[t.mode]}</p>}
                      {t.text && <p className="whitespace-pre-wrap break-words">{t.text}</p>}
                      {t.code && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <Paperclip className="size-3.5" /> {T.withCode}
                        </p>
                      )}
                    </li>
                  ) : (
                    <li key={i} className={cn("text-[15px]", t.err ? "rounded-2xl bg-danger-soft px-3.5 py-2.5" : "py-1")}>
                      <div className="prose-nd prose-sm max-w-none break-words [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-[#0f1115] [&_pre]:p-3 [&_pre]:text-[#e6e6e6] [&_table]:block [&_table]:overflow-x-auto">
                        <ReactMarkdown remarkPlugins={MD_MATH} components={{ ...MATH_PARTS, img: () => null }}>
                          {mathMd(tidyTex(t.text))}
                        </ReactMarkdown>
                      </div>
                    </li>
                  ),
                )}
                {busy && (
                  <li className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> {T.thinking}
                  </li>
                )}
                              </ul>
            )}
          </div>
          {user && !locked && !list && (
            <div className="px-3 pb-3 pt-2">
              {ctx?.code && (
                <p className="mb-2 flex items-center gap-1.5 rounded-xl bg-muted px-2.5 py-1.5 text-xs">
                  <Paperclip className="size-3.5" /> <span className="flex-1">{T.withCode}</span>
                  <button type="button" onClick={() => setCtx(null)} aria-label="×" className="rounded-full p-0.5 hover:bg-background">
                    <X className="size-3.5" />
                  </button>
                </p>
              )}
              {/* The composer, shaped like a chat app's: the text on top, the mode pill left, voice and send right. */}
              <div className="rounded-[1.75rem] border border-border bg-card p-2 shadow-[0_0_0_0.5px_rgb(0_0_0/0.04),0_2px_14px_rgb(0_0_0/0.08)] focus-within:border-foreground/25">
                {photo && (
                  <div className="flex items-center gap-3 px-1.5 pb-1 pt-1">
                    <span className="relative shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element -- a data: thumbnail */}
                      <img src={photo.thumb} alt={T.photoSent} className="size-16 rounded-xl object-cover" />
                      <button type="button" onClick={() => setPhoto(null)} aria-label={`${T.photoSent} ×`} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border-2 border-card bg-foreground text-background">
                        <X className="size-3.5" />
                      </button>
                    </span>
                    <p className="text-xs leading-snug text-muted-foreground">{T.photoTip}</p>
                  </div>
                )}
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
                    setNote(p ? null : T.photoBad);
                    if (p) setPhoto(p);
                  }}
                />
                <textarea
                  ref={box}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  rows={1}
                  maxLength={QUESTION_MAX}
                  placeholder={T.ph}
                  className="block max-h-40 min-h-12 w-full resize-none bg-transparent px-2.5 pt-1.5 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground"
                />
                <div className="mt-1 flex items-center gap-1.5">
                  <button type="button" onClick={() => file.current?.click()} aria-label={T.photo} title={T.photo} className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-muted/70 active:scale-95">
                    <ImagePlus className="size-5" />
                  </button>
                  <div className="relative min-w-0">
                    <button type="button" onClick={() => setModeMenu((v) => !v)} aria-haspopup="menu" aria-expanded={modeMenu} className="inline-flex h-10 max-w-full items-center gap-1.5 truncate rounded-full bg-muted px-4 text-sm font-semibold transition hover:bg-muted/70">
                      <span className="truncate">{T.modes[mode]}</span> <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                    {modeMenu && (
                      <ul role="menu" className="animate-menu-in absolute bottom-full left-0 z-10 mb-2 min-w-44 rounded-2xl border border-border bg-card p-1.5 shadow-float">
                        {MODES.map((m) => (
                          <li key={m}>
                            <button
                              type="button"
                              role="menuitemradio"
                              aria-checked={m === mode}
                              onClick={() => (setMode(m), setModeMenu(false))}
                              className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm", m === mode ? "bg-muted font-bold" : "hover:bg-muted/60")}
                            >
                              {T.modes[m]} {m === mode && <Check className="size-4" />}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <VoiceButton className="ml-auto size-10 shrink-0 rounded-full bg-muted" label={T.voice} onStart={() => (voiceBase.current = q.trim())} onText={(t) => setQ(voiceBase.current ? `${voiceBase.current} ${t}` : t)} onError={(code) => setVoiceErr(code || null)} />
                  <button type="button" onClick={() => void send()} disabled={busy || (!q.trim() && !photo && !ctx?.code)} aria-label={T.send} className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background transition active:scale-95 disabled:opacity-35">
                    <ArrowUp className="size-5" />
                  </button>
                </div>
              </div>
              {note && (
                <p role="status" className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-center text-xs">
                  {note}
                </p>
              )}
              {voiceErr && (
                <p role="status" className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-center text-xs">
                  {voiceErr === "not-allowed" || voiceErr === "service-not-allowed" ? T.voiceDenied : voiceErr === "no-speech" ? T.voiceNoSpeech : T.voiceFailed}
                </p>
              )}
              <p className="mt-2 text-center text-[11px] leading-snug text-muted-foreground">
                {T.disclaimer}
                {left !== null && ` · ${T.remaining.replace("{n}", formatNumber(left, locale as Locale))}`}
              </p>
            </div>
          )}
        </div>
      </Overlay>
      {dialog}
    </>
  );
}
