"use client";

import { ArrowUp, ChevronRight, History, LifeBuoy, Loader2, LogIn, Megaphone, Minus, Paperclip, Send, Sparkles, SquarePen, FileText, X } from "@/components/icons";
import { stayHere } from "@/components/layout/nav-progress";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { usePrefs } from "@/components/account/prefs-provider";
import { toast } from "@/components/community/toast";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { VoiceButton } from "@/components/ui/voice-button";
import { addText } from "@/components/photo/photo-text";
import { chatTitle } from "@/lib/browser/chat-store";
import { accountChat, clearGuest, guestChat, keepableId, keepGuest, newDishaId, readChats, syncChat, syncWaiting, trashAccountChat, writeChats, type DishaCard, type DishaErrorKey, type DishaMsg, type DishaSource } from "@/lib/browser/disha-store";
import { askLocal, openLocal } from "@/lib/browser/disha-local";
import type { Photo } from "@/lib/browser/photo";
import { chatSubject } from "@/lib/help/chat-subject";
import { formatNumber } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import type { Dict } from "@/lib/i18n/dict";
import { QUESTION_MAX, type TutorMode } from "@/lib/ict/tutor-rules";
import { cn } from "@/lib/utils";

import { ToolIcon } from "@/components/study/kit/tool-icon";
import { deskHints, TEXT_WORDS } from "@/lib/help/desk-hint";
import { handFile, handOver } from "@/lib/browser/draft";
import { deskOf, type DeskTool } from "@/lib/study/tools";

import { AgentBubble, AnswerKeep } from "./disha-answer";
import { AnswerSay, ChatSay } from "./answer-say";
import { DishaFace } from "./disha-face";
import { DishaHeard } from "./disha-heard";
import { DishaOffer } from "./disha-offer";
import { DishaHistory, type HistoryRow } from "./disha-history";
import { DishaAttach } from "./disha-photo";
import { DishaStart } from "./disha-start";
import type { DishaAsk } from "./open-sathi";
import { useChat } from "@/components/messages/chat-dock";
import { useStarters } from "./use-starters";

// The place for a study tool beside the talk loads when the first one is opened.
// The list of everything she can do, on the first "/".
const DishaSlash = dynamic(() => import("./disha-slash"), { ssr: false });
const DishaDesk = dynamic(() => import("./disha-desk").then((m) => m.DishaDesk), { ssr: false });

type A = Dict["help"]["agent"];
type Reply = { job?: Extract<Msg, { from: "agent" }>["job"]; lang: "bn" | "en"; text: string; cards?: DishaCard[]; suggestions: string[]; handoff?: boolean; login?: boolean; sources?: DishaSource[]; remaining?: number | null; cost?: number; error?: DishaErrorKey; source?: string; ref?: string; receipt?: string; of?: string; sig?: string; offer?: { credits: number; left: number; first: boolean; go?: boolean } };
type Msg = DishaMsg;
type ErrorKey = DishaErrorKey;
/** What the server says it is doing (lib/ai/run). */
type WaitStep = "send" | "read" | "write" | "check" | "again";

/** The reply, after the steps told before it. */
async function readReply(res: Response, onStep: (s: WaitStep) => void): Promise<Reply> {
  const reader = res.body!.getReader();
  const text = new TextDecoder();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    rest += done ? "" : text.decode(value, { stream: true });
    const lines = rest.split("\n");
    rest = lines.pop()!;
    for (const line of lines) {
      if (!line.trim()) continue;
      const v = JSON.parse(line) as { step?: WaitStep; reply?: Reply; error?: string };
      if (v.reply) return v.reply;
      if (v.error) throw new Error(v.error);
      if (v.step) onStep(v.step);
    }
    if (done) throw new Error("connection");
  }
}

const stamp = () => Date.now();
/** The way of teaching behind what was understood; as modeOf in lib/help/intent.ts, which stays out of the page. */
const MODE_OF: { [k in NonNullable<Reply["job"]>]?: TutorMode } = { solve: "solve", hint: "hint", quiz_me: "test", example: "example", mistake: "mistake", code: "code", steps: "steps", fix: "fix" };
const modeAt = (m: Msg | undefined) => (m?.from === "user" ? m.mode : undefined);

/** What is on screen, for the greeting and the first suggestions (the server reads the address itself). */
function placeOf(path: string): "ictLesson" | "ict" | "read" | "site" {
  if (/^\/(bn|en)\/ict\/(?!lab|code|challenges|tests|progress)[^/]+\/[^/]+/.test(path)) return "ictLesson";
  if (/^\/(bn|en)\/ict(\/|$)/.test(path)) return "ict";
  if (/\/courses\/[^/]+\/learn\/[^/]+$/.test(path) || document.querySelector('meta[property="og:type"][content="article"]')) return "read";
  return "site";
}

/** A small round button with something to ask. */
const chip = "min-h-11 rounded-full border border-border bg-background px-3.5 py-1.5 text-left text-sm font-medium transition hover:bg-muted";

/** What can be done with the photo in the box, one press each. */
function ActChips({ acts, onPick }: { acts: Partial<Record<TutorMode, string>>; onPick: (m: TutorMode) => void }) {
  return (Object.entries(acts) as [TutorMode, string][]).map(([m, label]) => (
    <button key={m} type="button" onClick={() => onPick(m)} className={chip}>
      {label}
    </button>
  ));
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
  const { level } = usePrefs();
  // Disha is on screen: the files she answers this reader from are loaded, and chosen anew with the page or the class.
  useEffect(() => {
    if (status !== "ready") return;
    const t = setTimeout(() => void openLocal({ userId, level, locale }).catch(() => {}), 80);
    return () => clearTimeout(t);
  }, [status, userId, level, locale, path]);
  const [place, setPlace] = useState<ReturnType<typeof placeOf>>("site");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [list, setList] = useState(false);
  // The list of old conversations is a step inside the chat: a phone's "back" closes it first.
  const chat = useChat();
  const leaveList = useRef<(() => void) | null>(null);
  const openList = () => {
    const close = () => ((leaveList.current = null), setList(false));
    leaveList.current = (variant === "popup" ? chat?.step(close) : null) ?? close;
    setList(true);
  };
  const closeList = () => leaveList.current?.();
  const [text, setText] = useState("");
  const T = dishaText(locale);
  /** A way of helping they chose themselves ("/", a button) for the next message; otherwise Disha understands. */
  const [chosen, setChosen] = useState<TutorMode | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [slashHits, setSlashHits] = useState<number | null>(null);
  const router = useRouter();
  const [step, setStep] = useState<WaitStep>("send");
  const waiting = useRef<AbortController | null>(null);
  /** The answer that has just come: a long one opens part by part. */
  const [newest, setNewest] = useState<number | null>(null);
  const [ctx, setCtx] = useState<DishaAsk | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const log = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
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
      const old = readChats(userId);
      const had = old.find((c) => c.id === id);
      const subject = had?.extra?.subject && had.extra.subject !== "other" ? had.extra.subject : chatSubject(good.flatMap((m) => (m.from === "user" ? [m.text] : [])), window.location.pathname);
      writeChats(userId, [{ id, title: chatTitle(title), updatedAt: stamp(), msgs: good, extra: { ...had?.extra, subject, dirty: true } }, ...old.filter((c) => c.id !== id)]);
    },
    [userId, L.photoSent, L.name],
  );
  /** Into the account, for the other devices. If it had to become a conversation of its own, it goes on as that one. */
  const sync = (id: string) => {
    if (!userId) return;
    void syncChat(userId, id, (to) => {
      if (chatNow.current !== id) return;
      chatNow.current = to;
      setChatId(to);
    }).catch(() => {});
  };
  /** Everything the account doesn't have yet. */
  const syncAll = useCallback(async () => {
    if (!userId) return;
    await syncWaiting(userId, (from, to) => {
      if (chatNow.current !== from) return;
      chatNow.current = to;
      setChatId(to);
    });
  }, [userId]);
  const show = (id: string, all: Msg[]) => {
    setNewest(null);
    setChosen(null);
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
    let id = newDishaId();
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
    void syncAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, status]);

  useEffect(() => {
    const el = log.current;
    if (!el || list) return;
    // A long answer is read from its beginning, under its question; an offer ends with its button, which must show.
    const end = msgs.at(-1);
    const q = newest !== null && !(end?.from === "agent" && end.offer) && msgs.at(-1)?.id === newest ? [...el.querySelectorAll<HTMLElement>("[data-mine]")].at(-1) : null;
    if (q) el.scrollTo({ top: q.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 12, behavior: "smooth" });
    else el.scrollTo({ top: msgs.length ? el.scrollHeight : 0, behavior: msgs.length > 2 ? "auto" : "smooth" });
  }, [msgs, busy, list, newest]);
  // The box is as tall as its text, up to a limit.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [text, list]);

  const history = (all: Msg[], n = 8) =>
    all
      .filter((m) => !(m.from === "agent" && (m.error || m.offer)))
      .slice(-n)
      .map((m) => ({ ...(m.from === "agent" && m.sig && { sig: m.sig }), role: m.from, text: `${m.from === "user" && m.pic ? "[photo] " : ""}${m.text}`.slice(0, 3000) }));

  /** What was just asked with its photo or code, to go on with once they agree to the price. */
  const asking = useRef<{ id: number; photo: Photo | null; ctx: DishaAsk | null } | null>(null);

  async function send(q: string, base?: Msg[], as?: TutorMode, yes?: { pay?: number; upTo?: number; photo: Photo | null; ctx: DishaAsk | null }, fresh = false) {
    q = q.trim();
    const how = as ?? chosen ?? undefined;
    const on = yes ? yes.ctx : ctx;
    const code = on?.code;
    const pic = yes ? yes.photo : photo;
    if (busy || !chatId || (!q && !code && !pic)) return;
    // One from an older version of the site gets an id the account can keep it under.
    const id = userId ? keepableId(chatId) : chatId;
    if (id !== chatId) {
      if (userId) writeChats(userId, readChats(userId).map((c) => (c.id === chatId ? { ...c, id } : c)));
      chatNow.current = id;
      setChatId(id);
    }
    const before = base ?? msgs;
    const seq = Math.max(0, ...before.map((m) => m.id)) + 1;
    const mine: Msg = { id: seq, from: "user", text: q.slice(0, QUESTION_MAX), ...(how && { mode: how }), ...(code && { code: true }), ...(pic && { pic: pic.thumb }) };
    const sent = [...before, mine];
    setMsgs(sent);
    keep(id, sent);
    setText("");
    setPhoto(null);
    setNote(null);
    setChosen(null);
    setCtx((c) => (c?.lesson ? { lesson: c.lesson } : null));
    asking.current = { id: seq, photo: pic, ctx: on };
    setBusy(true);
    setStep("send");
    const stop = new AbortController();
    waiting.current = stop;
    let reply: Msg;
    // Working through something with hints goes on until the whole solution is asked for.
    const hinting = [...before].reverse().flatMap((m) => (m.from === "user" ? [m.mode] : []))[0] === "hint" || undefined;
    try {
      const lastSaid = [...before].reverse().find((m) => m.from === "agent" && !m.offer && !m.error);
      const ask = async (pay?: number) => {
        const res = await fetch("/api/help/agent", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/x-ndjson" },
        signal: stop.signal,
        body: JSON.stringify({ message: mine.text, locale, history: history(before), path: window.location.pathname.slice(0, 400), mode: how, hinting, lesson: on?.lesson, code, codeLang: code ? on?.lang : undefined, output: code ? on?.output?.slice(0, 4000) : undefined, pay, upTo: pay === undefined ? undefined : yes?.upTo, of: lastSaid?.from === "agent" ? lastSaid.of : undefined, ...(pic && (pay === undefined ? { pictured: true } : { photo: pic.data })) }),
        });
        if (!res.ok) throw new Error(res.status === 429 ? "slow" : "connection");
        return readReply(res, setStep);
      };
      // First what this device knows itself; it says so only when the server would answer the same.
      const plain = !fresh && !pic && !code && yes?.pay === undefined && (!on?.lesson || course);
      const here = plain ? await askLocal({ message: mine.text, mode: how, hinting, history: history(before), of: lastSaid?.from === "agent" ? lastSaid.of : undefined }, { userId, level, locale }).catch(() => null) : null;
      if (stop.signal.aborted) throw new Error("stopped");
      // A photo leaves this device only once the price is agreed.
      let r: Reply = here ?? (await ask(yes?.pay));
      if (r.offer?.go) r = await ask(r.offer.credits);
      if (r.remaining !== undefined) setLeft(r.remaining);
      const mode = r.job && MODE_OF[r.job];
      if (mode) mine.mode = mode;
      if (r.error) reply = { id: seq + 1, from: "agent", text: "", error: r.error, cards: r.cards };
      else reply = { id: seq + 1, from: "agent", ...(r.job && { job: r.job }), ...(r.of && { of: r.of }), ...(r.sig && { sig: r.sig }), ...(r.offer && { offer: { credits: r.offer.credits, left: r.offer.left, first: r.offer.first } }), text: r.text, cards: r.cards, suggestions: r.suggestions, handoff: r.handoff, login: r.login, sources: r.sources, cost: r.cost, ...(r.ref && r.source !== "smalltalk" && r.source !== "chat" && !r.offer && { ref: r.ref, receipt: r.receipt }) };
    } catch (e) {
      if (stop.signal.aborted) {
        // They stopped it: the question goes back into the box.
        setBusy(false);
        const kept = sent.slice(0, -1);
        if (chatNow.current === id) {
          setMsgs(kept);
          setText(q);
          setChosen(how ?? null);
          setNote(T.stopped);
          if (pic) setPhoto(pic);
        }
        if (userId && !kept.length) writeChats(userId, readChats(userId).filter((c) => c.id !== id));
        else keep(id, kept);
        return;
      }
      const key = e instanceof Error && e.message in L.errors ? (e.message as ErrorKey) : "connection";
      reply = { id: seq + 1, from: "agent", text: "", error: key };
    }
    setBusy(false);
    keep(id, [...sent, reply]);
    if (chatNow.current === id) {
      setMsgs([...sent, reply]);
      setNewest(reply.id);
    }
    if (!(reply.from === "agent" && reply.error)) sync(id);
    if (window.matchMedia("(min-width: 768px)").matches) box.current?.focus();
  }

  /** They agreed: the same question goes on, with what came with it. */
  const agree = (m: Extract<Msg, { from: "agent" }>, always: boolean) => {
    const mine = msgs.at(-2);
    if (!m.offer || mine?.from !== "user") return;
    const had = asking.current?.id === mine.id ? asking.current : null;
    // After a reload the photo or code is no longer here.
    if (!had && (mine.pic || mine.code)) {
      setText(mine.text);
      setChosen(mine.mode ?? null);
      setNote(T.offer.again);
      return;
    }
    void send(mine.text, msgs.slice(0, -2), mine.mode, { pay: m.offer.credits, upTo: always ? Math.max(5, m.offer.credits) : undefined, photo: had?.photo ?? null, ctx: had?.ctx ?? null });
  };

  /** Sends what is written as this job (the buttons above the box). */
  const sendAs = (m: TutorMode) => void send(text, undefined, m);
  /** The last question again, understood as they say. */
  const redo = (m: TutorMode) => {
    const mine = msgs.at(-2);
    if (mine?.from !== "user") return;
    const had = asking.current?.id === mine.id ? asking.current : null;
    if (!had && (mine.pic || mine.code)) {
      setText(mine.text);
      setChosen(m);
      setNote(T.heard.again);
      return;
    }
    void send(mine.text, msgs.slice(0, -2), m, { photo: had?.photo ?? null, ctx: had?.ctx ?? null });
  };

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
      if (a.question && !a.draft) return void send(a.question, undefined, undefined, undefined, a.fresh);
      if (a.mode) setChosen(a.mode);
      setCtx(a.code || a.lesson ? a : null);
      if (a.question) setText(a.question);
      box.current?.focus();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask, chatId, busy]);

  const said = (at: number, v: { said?: 1 | -1; reported?: boolean }) => {
    const all = msgs.map((m) => (m.id === at && m.from === "agent" ? { ...m, ...v } : m));
    setMsgs(all);
    if (chatId) {
      keep(chatId, all);
      sync(chatId);
    }
  };

  const fresh = () => {
    show(newDishaId(), []);
    setText("");
    setPhoto(null);
    setPdf(null);
    setCtx(null);
    if (!userId) clearGuest();
    setTimeout(() => box.current?.focus(), 50);
  };
  const openRow = async (r: HistoryRow): Promise<"gone" | "offline" | void> => {
    if (!userId) return;
    const local = readChats(userId).find((c) => c.id === r.id);
    if (r.fresh && local) return show(local.id, local.msgs);
    const got = await accountChat(userId, r.id);
    if (got === "gone") return "gone";
    // Offline: the older copy on this device is better than nothing.
    if (!got) return local ? show(local.id, local.msgs) : "offline";
    show(got.id, got.msgs);
  };
  const removeRow = async (r: HistoryRow): Promise<boolean> => {
    if (!userId || !(await confirm({ title: L.removeChat, text: r.here ? r.title : `${r.title}\n\n${T.chats.trash}`, mode: r.here ? "forever" : "trash", confirmLabel: L.remove }))) return false;
    if (!r.here && !(await trashAccountChat(r.id))) {
      toast(T.after.failed);
      return false;
    }
    writeChats(userId, readChats(userId).filter((x) => x.id !== r.id));
    if (r.id === chatId) {
      const id = newDishaId();
      chatNow.current = id;
      setChatId(id);
      setMsgs([]);
    }
    return true;
  };
  const choose = (m: TutorMode) => {
    setChosen(m);
    box.current?.focus();
  };

  /** Open a study tool here; what is in the box goes along when it is a text to work with. */
  const toTool = (tool: DeskTool, take = false) => {
    if (take && text.trim()) {
      handOver(tool, { text: text.trim() });
      setText("");
    }
    chat?.openDesk(tool);
  };
  /** A PDF goes on in the tool that does what they pressed; it never leaves the device by itself. */
  const withPdf = (to: "talk" | "compress" | "split" | "to-images") => {
    if (!pdf) return;
    handFile(pdf);
    setPdf(null);
    if (to === "talk") toTool("pdf");
    else router.push(`/${locale}/tools/pdf/${to}`);
  };
  // "/" first: the list of everything she can do. Where nothing fits, it is a message like any other.
  const slash = text.startsWith("/") && !text.includes("\n") && !busy ? text.slice(1) : null;
  const listed = slash !== null && slashHits !== 0;
  const leaveSlash = useCallback(() => {
    setText("");
    setSlashHits(null);
  }, []);
  const acts = busy ? null : photo ? T.acts.photo : ctx?.code ? T.acts.code : null;
  const hints = busy || slash !== null || photo || ctx?.code ? [] : deskHints(text);
  const desk = chat?.desk ?? null;

  const last = msgs[msgs.length - 1];
  const lastAsked = [...msgs].reverse().find((m) => m.from === "user");
  const lastQuestion = [...msgs].reverse().find((m) => m.from === "user")?.text ?? "";
  const fixed = place === "ictLesson" ? L.course.lessonStarters : place === "ict" ? L.course.starters : place === "read" ? L.readStarters : L.site.starters;
  const start = useStarters(status !== "loading" && msgs.length === 0, path, locale, userId, fixed);
  const ph = chosen ? T.ph[chosen] : W.ph;
  const iconBtn = "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";

  return (
    <div
      className={cn("@container flex h-full min-h-0 w-full bg-card", variant === "pane" && "overflow-hidden rounded-3xl shadow-soft", className)}
      onClickCapture={(e) => {
        // A link to a study tool, in an answer or inside another tool: it opens here.
        const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
        if (!chat || !a || e.defaultPrevented || a.target === "_blank" || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const url = new URL(a.href, window.location.href);
        const to = url.origin === window.location.origin ? deskOf(url.pathname + url.search) : null;
        if (!to) return;
        e.preventDefault();
        stayHere();
        // A long text just sent goes along to the tool that works with it.
        if ((to.tool === "writing" || to.tool === "quiz") && lastQuestion.split(/\s+/).length >= TEXT_WORDS) handOver(to.tool, { text: lastQuestion });
        chat.openDesk(to.tool, to.search);
      }}
    >
      {desk && chat && <DishaDesk lang={locale} desk={desk} who={userId} onOpen={chat.openDesk} onStay={chat.stayDesk} onLeave={chat.leave} onClose={chat.closeDesk} className="flex-1" />}
      <div className={cn("@container flex min-h-0 flex-col", desk ? "w-[23rem] shrink-0 border-l border-border @max-6xl:hidden" : "w-full")}>
      {/* Who you're talking to */}
      <div className={cn("flex items-center border-b border-border", variant === "popup" ? "gap-1.5 px-1.5 py-1.5 pl-3" : "gap-2.5 px-3 py-2.5 sm:px-4")}>
        <DishaFace className={variant === "popup" ? "size-9 max-sm:size-10" : "size-10"} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold leading-tight">{L.name}</p>
          <p className="truncate text-xs text-muted-foreground">{L.role}</p>
        </div>
        {user && (
          <button type="button" onClick={() => (list ? closeList() : openList())} aria-pressed={list} title={L.history} aria-label={L.history} className={cn(iconBtn, list && "bg-muted text-foreground")}>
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

      {list && userId ? (
        <DishaHistory locale={locale} labels={L} userId={userId} now={chatId} onBack={closeList} onSync={syncAll} onOpen={openRow} onRemove={removeRow} onAsk={(q) => (closeList(), void send(q))} />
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
                <AgentBubble locale={locale} text={start?.closed?.text ?? start?.hello ?? (user ? W.introUser.replace("{name}", user.name.split(" ")[0]) : W.intro)}>
                  {start?.closed?.why === "guest" && (
                    <Link href={`/${locale}/login?next=${encodeURIComponent(path)}`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      <LogIn className="size-4" /> {L.login}
                    </Link>
                  )}
                  {start?.closed?.why === "off" && <Handoff locale={locale} labels={L} question="" transcript={[]} signedIn={!!user} />}
                </AgentBubble>
              )}
              {msgs.length === 0 && !start?.closed && !text.trim() && (
                <DishaStart
                  locale={locale}
                  weak={start?.weak ?? []}
                  starters={start?.starters ?? null}
                  cost={start?.cost}
                  onWeak={(q) => {
                    choose("test");
                    setText(q);
                  }}
                  onAsk={(q) => void send(q)}
                />
              )}
              {msgs.map((m, at) =>
                m.from === "user" ? (
                  <li key={m.id} data-mine className="flex justify-end">
                    <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-primary px-4 py-2.5 text-[15px] text-primary-foreground">
                      {/* eslint-disable-next-line @next/next/no-img-element -- a data: thumbnail kept on this device */}
                      {m.pic && <img src={m.pic} alt={L.photoSent} className="mb-2 max-h-48 rounded-xl" />}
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
                    locale={locale}
                    inParts={m.id === newest}
                    text={m.error ? L.errors[m.error] : m.text}
                    failed={!!m.error}
                    head={
                      !m.error && (m.job || msgs[at - 1]?.from === "user") ? (
                        <DishaHeard locale={locale} job={m.job} mode={modeAt(msgs[at - 1])} modes={L.modes} onChange={m.id === last?.id && !busy ? redo : undefined} />
                      ) : undefined
                    }
                    onRetry={m.error && !["quota", "limit", "exam", "pro"].includes(m.error) && m.id === last?.id ? () => void send(lastQuestion, msgs.slice(0, -2), [...msgs].reverse().flatMap((x) => (x.from === "user" ? [x.mode] : []))[0]) : undefined}
                    retry={L.retry}
                  >
                    {m.error === "limit" && (
                      <Link href={`/${locale}/account?tab=usage`} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-semibold">
                        {T.offer.settings}
                      </Link>
                    )}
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
                    {m.offer && m.id === last?.id && !busy && <DishaOffer locale={locale} offer={m.offer} onYes={(always) => agree(m, always)} />}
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
                    {m.id === last?.id && (m.receipt || m.of) && !m.error && !busy && (
                      <div className="mt-2" data-disha-next>
                        <div className="flex flex-wrap gap-1.5">
                          {(lastAsked?.from === "user" && lastAsked.mode === "hint"
                            ? ([
                                [T.hint.next, "hint"],
                                [T.hint.lost, "hint"],
                                [T.hint.answer, "solve"],
                              ] as const)
                            : ([
                                [T.after.simple, "explain", T.after.ask.simple],
                                [T.after.points, "explain", T.after.ask.points],
                                [T.after.example, "explain", T.after.ask.example],
                                [T.after.other, "explain", T.after.ask.other],
                                [T.after.quiz, "test", T.after.ask.quiz],
                              ] as const)
                          ).map(([label, how, say]) => (
                            <button key={label} type="button" onClick={() => void send(say ?? label, undefined, how)} className="min-h-11 rounded-full border border-border bg-background px-3.5 text-sm font-medium transition hover:bg-muted">
                              {label}
                            </button>
                          ))}
                        </div>
                        {!!m.cost && <p className="mt-1 px-1 text-xs text-muted-foreground">{T.after.each.replace("{n}", formatNumber(m.cost, locale))}</p>}
                      </div>
                    )}
                    {m.ref && !m.error && (
                      <div className="mt-1 flex flex-wrap items-center">
                        <AnswerKeep locale={locale} question={msgs[at - 1]?.text ?? ""} answer={m.text} signedIn={!!user} />
                      </div>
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
                    <span className="ml-1.5 text-sm text-muted-foreground" data-disha-step={step}>
                      {T.steps[step]}
                    </span>
                  </span>
                  <button type="button" onClick={() => waiting.current?.abort()} className="h-11 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
                    {T.stop}
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className={cn("w-full shrink-0 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]", variant !== "popup" && "mx-auto max-w-3xl")}>
            {!busy && <ChatSay locale={locale} reply={last?.from === "agent" ? last.ref : undefined} questions={msgs.filter((m) => m.from === "user").length} />}
            {/* What follows on from an answer the site gave itself; the teacher's have their own buttons. */}
            {!busy && last?.from === "agent" && !last.error && !last.receipt && !last.of && !last.offer && (last.suggestions?.length ?? 0) > 0 && (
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
            {slash !== null && <DishaSlash locale={locale} query={slash} box={box} modes={L.modes} onCount={setSlashHits} onClose={leaveSlash} onMode={(m) => (leaveSlash(), choose(m))} onDesk={(k) => (leaveSlash(), toTool(k))} onGo={(href) => (leaveSlash(), router.push(href))} />}
            {(acts || pdf) && (
              <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label={T.acts.label} data-disha-acts>
                {acts
                  ? <ActChips acts={acts} onPick={sendAs} />
                  : (["talk", "compress", "split", "to-images"] as const).map((k) => (
                      <button key={k} type="button" onClick={() => withPdf(k)} className={chip}>
                        {T.acts.pdf[k]}
                      </button>
                    ))}
              </div>
            )}
            {hints.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2" data-disha-hints>
                {hints.map((k) => (
                  <button key={k} type="button" onClick={() => toTool(k, k === "quiz" || k === "writing" ? text.trim().split(/\s+/).length >= TEXT_WORDS : false)} className={cn(chip, "inline-flex items-center gap-2 pl-2")}>
                    <ToolIcon tool={k} className="size-7 rounded-lg" /> {T.desk.hints[k]}
                  </button>
                ))}
              </div>
            )}
            <form
              className="rounded-[1.6rem] border border-border bg-card p-1.5 focus-within:border-foreground/25"
              onSubmit={(e) => {
                e.preventDefault();
                if (!listed) void send(text);
              }}
            >
              {pdf && (
                <p className="flex items-center gap-2.5 p-1.5 text-sm">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                    <FileText className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">{pdf.name}</span>
                  <button type="button" onClick={() => setPdf(null)} aria-label={`${L.remove}: ${pdf.name}`} className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                    <X className="size-4" />
                  </button>
                </p>
              )}
              {chosen && (
                <p className="flex flex-wrap items-center gap-x-2 px-1.5 pt-1" data-disha-chosen={chosen}>
                  <button type="button" onClick={() => setChosen(null)} aria-label={T.slash.off.replace("{job}", L.modes[chosen])} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-muted px-3 text-[13px] font-semibold transition hover:bg-border/70">
                    {L.modes[chosen]} <X className="size-3.5" />
                  </button>
                  {chosen === "hint" && <span className="min-w-0 flex-1 basis-40 text-xs leading-snug text-muted-foreground">{T.hintNote}</span>}
                </p>
              )}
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
                    if (!listed) void send(text);
                  }
                }}
                placeholder={ph}
                aria-label={ph}
                {...(slash !== null && { role: "combobox", "aria-expanded": true, "aria-autocomplete": "list" as const, "aria-controls": "disha-slash" })}
                className="block max-h-36 min-h-10 w-full resize-none bg-transparent px-2.5 py-1.5 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground"
              />
              <div className="flex items-center gap-1.5">
                <DishaAttach
                  locale={locale}
                  photos={!!user}
                  room={QUESTION_MAX}
                  onPdf={(f) => {
                    setPdf(f);
                    setPhoto(null);
                  }}
                  onTool={(k) => toTool(k)}
                  onBad={() => setNote(L.photoBad)}
                  onPhoto={(p) => {
                    setPhoto(p);
                    setPdf(null);
                    setNote(null);
                    box.current?.focus();
                  }}
                  onText={(more) => {
                    setText((v) => addText(v, more, QUESTION_MAX));
                    box.current?.focus();
                  }}
                />
                {!text && (
                  <button type="button" onClick={() => (setText("/"), box.current?.focus())} aria-label={T.slash.title} title={`${T.slash.title} (/)`} className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-lg font-semibold transition hover:bg-border/70">
                    /
                  </button>
                )}
                <VoiceButton
                  className="ml-auto size-11 shrink-0 rounded-full bg-muted"
                  label={L.voice}
                  onStart={() => (voiceBase.current = text.trim())}
                  onText={(t) => setText(voiceBase.current ? `${voiceBase.current} ${t}` : t)}
                  onError={(code) => setNote(!code ? null : code === "not-allowed" || code === "service-not-allowed" ? L.voiceDenied : code === "no-speech" ? L.voiceNoSpeech : L.voiceFailed)}
                />
                <button type="submit" disabled={busy || listed || !chatId || (!text.trim() && !photo && !ctx?.code)} aria-label={L.send} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition active:scale-95 disabled:opacity-35">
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
    </div>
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
