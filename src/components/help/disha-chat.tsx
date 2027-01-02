"use client";

import { ArrowDown, ArrowUp, Coins, LifeBuoy, Loader2, LogIn, Maximize2, Megaphone, Menu, MessageCircleDashed, Minus, Paperclip, Send, Sparkles, Square, SquarePen, FileText, X } from "@/components/icons";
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
import { accountKey } from "@/lib/account-storage";
import { chatTitle } from "@/lib/browser/chat-store";
import { accountChat, clearGuest, guestChat, keepableId, keepGuest, newDishaId, readChats, keepTemp, syncNow, syncSoon, syncWaiting, tempChat, trashAccountChat, writeChats, DRAFT, OPEN_CHAT, type DishaCard, type DishaErrorKey, type DishaMsg, type DishaSource } from "@/lib/browser/disha-store";
import { askLocal, keepStyle, learnFrom, openLocal, styleOf } from "@/lib/browser/disha-local";
import type { Photo } from "@/lib/browser/photo";
import { chatSubject } from "@/lib/help/chat-subject";
import { CHAT_TURNS } from "@/lib/help/chat-text";
import type { ChatStyle } from "@/lib/help/style";
import { formatNumber } from "@/lib/i18n/config";
import { onSpend, standsNow } from "@/lib/browser/spend";
import type { Allow, Standing } from "@/lib/credits/rules";
import { creditText, standsText } from "@/lib/i18n/credits";
import { dishaText } from "@/lib/i18n/disha";
import type { Dict } from "@/lib/i18n/dict";
import { QUESTION_MAX, type TutorMode } from "@/lib/ict/tutor-rules";
import { cn } from "@/lib/utils";

import { ToolIcon } from "@/components/study/kit/tool-icon";
import type { SkillPart } from "@/lib/help/skill-parts";
import { deskHints, TEXT_WORDS } from "@/lib/help/desk-hint";
import { handFile, handOver } from "@/lib/browser/draft";
import { deskOf, type DeskTool } from "@/lib/study/tools";

import { AgentBubble } from "./disha-answer";
import { AnswerBar, ChatSay, type Way } from "./answer-say";
import { DishaFace } from "./disha-face";
import { DishaHeard } from "./disha-heard";
import { DishaOffer, DishaOwn } from "./disha-offer";
import { OwnMark } from "@/components/credits/own-line";
import { ownSay, ownText } from "@/lib/i18n/own-ai";
import { DishaHistory, type HistoryRow } from "./disha-history";
import { DishaMenu } from "./disha-menu";
import { DishaAttach } from "./disha-photo";
import { DishaStart } from "./disha-start";
import { FoundCards, MyTurn } from "./disha-turn";
import type { DishaAsk } from "./open-sathi";
import { insideKit, KIT_LIST } from "@/lib/course-kit/kit";
import { useChat } from "@/components/messages/chat-dock";
import { useStarters } from "./use-starters";

// The place for a study tool beside the talk loads when the first one is opened.
// The list of everything she can do, on the first "/".
const DishaSlash = dynamic(() => import("./disha-slash"), { ssr: false });
// A skill inside the talk: a quiz, the routine, how ready they are.
const DishaSkill = dynamic(() => import("./disha-skill"), { ssr: false });
const DishaDesk = dynamic(() => import("./disha-desk").then((m) => m.DishaDesk), { ssr: false });

type A = Dict["help"]["agent"];
type Reply = { own?: boolean; style?: ChatStyle; job?: Extract<Msg, { from: "agent" }>["job"]; lang: "bn" | "en"; text: string; skill?: SkillPart; cards?: DishaCard[]; suggestions: string[]; handoff?: boolean; login?: boolean; sources?: DishaSource[]; remaining?: number | null; cost?: number; stands?: Standing; error?: DishaErrorKey; source?: string; ref?: string; receipt?: string; of?: string; sig?: string; offer?: { credits: number; left: number; first: boolean; go?: boolean } };
type Msg = DishaMsg;
type ErrorKey = DishaErrorKey;
/** When our side can't answer, their own AI account may, if they say so. */
const OWN_MAY = ["quota", "limit", "busy", "unavailable", "rejected"];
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
/** Kept for this tab and this account only. */
function tabGet(base: string, userId: string | null): string {
  try {
    return sessionStorage.getItem(accountKey(base, userId ?? "guest")) ?? "";
  } catch {
    return "";
  }
}
function tabPut(base: string, userId: string | null, v: string) {
  try {
    const key = accountKey(base, userId ?? "guest");
    if (v) sessionStorage.setItem(key, v);
    else sessionStorage.removeItem(key);
  } catch {
    /* private mode */
  }
}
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
  onExpand,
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
  /** To the full page, with the same conversation. */
  onExpand?: () => void;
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
  const [list, setList] = useState<false | "chats" | "settings">(false);
  // The list of old conversations is a step inside the chat: a phone's "back" closes it first.
  const chat = useChat();
  const leaveList = useRef<(() => void) | null>(null);
  const openList = (tab: "chats" | "settings" = "chats") => {
    const close = () => ((leaveList.current = null), setList(false));
    leaveList.current = (variant === "popup" ? chat?.step(close) : null) ?? close;
    setList(tab);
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
  /** What the next answers may take without asking, after the last one; changed at once with the settings, in any tab. */
  const [stands, setStands] = useState<Standing | null>(null);
  useEffect(() => onSpend((v) => setStands(standsNow(v))), []);
  const [confirm, dialog] = useConfirm(locale);
  const log = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const voiceBase = useRef("");
  // The conversation on screen, for an answer that arrives after switching to another one.
  const chatNow = useRef<string | null>(null);
  /** A temporary conversation: kept nowhere. */
  const [temp, setTemp] = useState(false);
  const tempId = useRef<string | null>(null);
  /** Conversations that got another id in the account; an answer on its way then still finds its own. */
  const moved = useRef(new Map<string, string>());
  const nowId = (id: string): string => (moved.current.has(id) ? nowId(moved.current.get(id)!) : id);
  const course = place === "ict" || place === "ictLesson";
  const W = course ? L.course : L.site;

  useEffect(() => {
    // The next page's own tags are in place a moment after the address changes.
    const t = setTimeout(() => setPlace(placeOf(path)), 60);
    return () => clearTimeout(t);
  }, [path]);

  const keep = useCallback(
    (id: string, all: Msg[]) => {
      const good = all.filter((m) => !(m.from === "agent" && m.error)).slice(-CHAT_TURNS);
      if (!good.length) return;
      if (tempId.current === id) {
        keepTemp(userId, good);
        return;
      }
      if (!userId) {
        keepGuest(good);
        return;
      }
      const first = good.find((m) => m.from === "user");
      const title = first?.text || (first?.from === "user" && first.pic ? L.photoSent : L.name);
      const old = readChats(userId);
      const had = old.find((c) => c.id === id);
      const subject = had?.extra?.subject && had.extra.subject !== "other" ? had.extra.subject : chatSubject(good.flatMap((m) => (m.from === "user" ? [m.text] : [])), window.location.pathname);
      writeChats(userId, [{ id, title: had?.extra?.named ? had.title : chatTitle(title), updatedAt: stamp(), msgs: good, extra: { ...had?.extra, subject, dirty: true } }, ...old.filter((c) => c.id !== id)]);
    },
    [userId, L.photoSent, L.name],
  );
  /** Into the account, for the other devices. If it had to become a conversation of its own, it goes on as that one. */
  const sync = (id: string) => {
    if (!userId || tempId.current === id) return;
    syncSoon(userId, id, (to) => {
      moved.current.set(id, to);
      if (chatNow.current !== id) return;
      chatNow.current = to;
      setChatId(to);
    });
  };
  // Left, or put in the background: what waits goes to the account now.
  useEffect(() => {
    const hide = () => document.visibilityState === "hidden" && syncNow(true);
    const leave = () => syncNow(true);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
      syncNow();
    };
  }, []);
  /** Everything the account doesn't have yet. */
  const syncAll = useCallback(async () => {
    if (!userId) return;
    await syncWaiting(userId, (from, to) => {
      moved.current.set(from, to);
      if (chatNow.current !== from) return;
      chatNow.current = to;
      setChatId(to);
    });
  }, [userId]);
  const show = (id: string, all: Msg[], passing = false) => {
    syncNow();
    // A temporary one is gone once it is left.
    keepTemp(userId, passing ? all : null);
    tempId.current = passing ? id : null;
    setTemp(passing);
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
    const passing = tempChat(userId);
    tempId.current = passing ? id : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- known only in the browser
    setTemp(!!passing);
    if (passing) all = passing;
    else if (userId) {
      if (guest.length) {
        keep(id, guest);
        clearGuest();
      } else {
        // The one open in this tab (it goes on when the window becomes the full page), else the latest.
        const kept = readChats(userId);
        const last = kept.find((c) => c.id === tabGet(OPEN_CHAT, userId)) ?? kept[0];
        if (last) {
          id = last.id;
          all = last.msgs;
        }
      }
    }
    chatNow.current = id;
     
    setChatId(id);
    setMsgs(all);
    setText((v) => v || tabGet(DRAFT, userId));
    void syncAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, status]);

  // What is being written outlives a closed window, a reload and the way to the full page.
  useEffect(() => {
    if (chatId) tabPut(DRAFT, userId, temp ? "" : text);
  }, [text, chatId, userId, temp]);
  useEffect(() => {
    if (chatId && !temp) tabPut(OPEN_CHAT, userId, chatId);
  }, [chatId, userId, temp]);

  // Scrolled up: a button leads back down. At the end, the end stays in view when the room changes (a phone's keyboard).
  const [away, setAway] = useState(false);
  const atEnd = useRef(true);
  const onScroll = () => {
    const el = log.current;
    if (!el) return;
    const left = el.scrollHeight - el.scrollTop - el.clientHeight;
    atEnd.current = left < 60;
    setAway(left > 240);
  };
  useEffect(() => {
    const el = log.current;
    if (!el) return;
    let h = el.clientHeight;
    const ro = new ResizeObserver(() => {
      const less = el.clientHeight < h;
      h = el.clientHeight;
      if (less && atEnd.current) el.scrollTop = el.scrollHeight;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [list]);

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
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text, list]);

  const history = (all: Msg[], n = 8) =>
    all
      .filter((m) => !(m.from === "agent" && (m.error || m.offer)))
      .slice(-n)
      .map((m) => ({ ...(m.from === "agent" && m.sig && { sig: m.sig }), role: m.from, text: `${m.from === "user" && m.pic ? "[photo] " : ""}${m.text}`.slice(0, 3000) }));

  /** What was just asked with its photo or code, to go on with once they agree to the price. */
  const asking = useRef<{ id: number; photo: Photo | null; ctx: DishaAsk | null } | null>(null);

  async function send(q: string, base?: Msg[], as?: TutorMode, yes?: { own?: boolean; pay?: number; allow?: Allow; photo: Photo | null; ctx: DishaAsk | null }, fresh = false) {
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
      const ask = async (pay?: number, withPhoto = pay !== undefined) => {
        const res = await fetch("/api/help/agent", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/x-ndjson" },
        signal: stop.signal,
        body: JSON.stringify({ message: mine.text, locale, history: history(before), path: window.location.pathname.slice(0, 400), mode: how, hinting, temp: tempId.current === id || undefined, style: styleOf(userId), lesson: on?.lesson, code, codeLang: code ? on?.lang : undefined, output: code ? on?.output?.slice(0, 4000) : undefined, own: yes?.own || undefined, pay, allow: pay === undefined ? undefined : yes?.allow, of: lastSaid?.from === "agent" ? lastSaid.of : undefined, ...(pic && (withPhoto ? { photo: pic.data } : { pictured: true })) }),
        });
        if (!res.ok) throw new Error(res.status === 429 ? "slow" : "connection");
        return readReply(res, setStep);
      };
      // First what this device knows itself; it says so only when the server would answer the same.
      const plain = !fresh && !pic && !code && yes?.pay === undefined && !yes?.own && (!on?.lesson || course);
      const here = plain ? await askLocal({ message: mine.text, mode: how, hinting, history: history(before), of: lastSaid?.from === "agent" ? lastSaid.of : undefined }, { userId, level, locale }).catch(() => null) : null;
      if (stop.signal.aborted) throw new Error("stopped");
      // A photo leaves this device only once the price is agreed.
      let r: Reply = here ?? (await ask(yes?.pay));
      // (Allowed before: sent without a price, so what stands is looked at again when it is taken.)
      if (r.offer?.go) r = await ask(undefined, true);
      if (r.remaining !== undefined) setLeft(r.remaining);
      // An answer that took nothing says nothing about it.
      if (r.stands || r.cost) setStands(r.stands ?? null);
      if (r.style) keepStyle(userId, r.style);
      // What it says about their studies, in a word or two; never of a temporary conversation (lib/help/chat-signals.ts).
      if (userId && tempId.current !== id && !r.error) learnFrom(mine.text, r.job, [...before].reverse().find((m) => m.from === "user")?.text);
      const mode = r.job && MODE_OF[r.job];
      if (mode) mine.mode = mode;
      if (r.error) reply = { id: seq + 1, from: "agent", text: "", error: r.error, cards: r.cards };
      else reply = { id: seq + 1, from: "agent", ...(r.own && { own: true }), ...(r.job && { job: r.job }), ...(r.of && { of: r.of }), ...(r.sig && { sig: r.sig }), ...(r.offer && { offer: { credits: r.offer.credits, left: r.offer.left, first: r.offer.first } }), text: r.text, ...(r.skill && { skill: r.skill }), cards: r.cards, suggestions: r.suggestions, handoff: r.handoff, login: r.login, sources: r.sources, cost: r.cost, ...(r.ref && r.source !== "smalltalk" && r.source !== "chat" && !r.offer && { ref: r.ref, receipt: r.receipt }) };
    } catch (e) {
      if (stop.signal.aborted) {
        // They stopped it: the question goes back into the box.
        setBusy(false);
        const kept = sent.slice(0, -1);
        const at = nowId(id);
        if (chatNow.current === at) {
          setMsgs(kept);
          setText(q);
          setChosen(how ?? null);
          setNote(T.stopped);
          if (pic) setPhoto(pic);
        }
        if (userId && !kept.length) writeChats(userId, readChats(userId).filter((c) => c.id !== at));
        else keep(at, kept);
        return;
      }
      const key = e instanceof Error && e.message in L.errors ? (e.message as ErrorKey) : "connection";
      reply = { id: seq + 1, from: "agent", text: "", error: key };
    }
    setBusy(false);
    const at = nowId(id);
    keep(at, [...sent, reply]);
    if (chatNow.current === at) {
      setMsgs([...sent, reply]);
      setNewest(reply.id);
    }
    if (!(reply.from === "agent" && reply.error)) sync(at);
    if (window.matchMedia("(min-width: 768px)").matches) box.current?.focus();
  }

  /** They agreed: the same question goes on, with what came with it. */
  const agree = (m: Extract<Msg, { from: "agent" }>, allow: Allow, own = false) => {
    const mine = msgs.at(-2);
    if ((!m.offer && !own) || mine?.from !== "user") return;
    const had = asking.current?.id === mine.id ? asking.current : null;
    // After a reload the photo or code is no longer here.
    if (!had && (mine.pic || mine.code)) {
      setText(mine.text);
      setChosen(mine.mode ?? null);
      setNote(T.offer.again);
      return;
    }
    void send(mine.text, msgs.slice(0, -2), mine.mode, { ...(own ? { own } : { pay: m.offer!.credits, allow }), photo: had?.photo ?? null, ctx: had?.ctx ?? null });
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

  const said = (at: number, v: { said?: 1 | -1; reported?: boolean; skill?: SkillPart }) => {
    const all = msgs.map((m) => (m.id === at && m.from === "agent" ? { ...m, ...v } : m));
    setMsgs(all);
    if (chatId) {
      keep(chatId, all);
      sync(chatId);
    }
  };

  const fresh = (passing = false) => {
    show(newDishaId(), [], passing);
    setText("");
    setPhoto(null);
    setPdf(null);
    setCtx(null);
    if (!userId && !passing) clearGuest();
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
  const empty = !!chatId && msgs.length === 0;
  const start = useStarters(status !== "loading" && msgs.length === 0, path, locale, userId, fixed);
  const ph = chosen ? T.ph[chosen] : W.ph;
  const full = variant === "pane";
  /** The newest answer, when it can be followed up; while working by hints the next hint is what follows. */
  const follows = (m: Extract<Msg, { from: "agent" }>) => m.id === last?.id && !!(m.receipt || m.of) && !m.error && !busy;
  const hintNow = (m: Extract<Msg, { from: "agent" }>) => follows(m) && lastAsked?.from === "user" && lastAsked.mode === "hint";
  /** The questions this one can be put as again, on the newest answer. */
  const ways = [
    { label: T.after.simple, how: "explain", say: T.after.ask.simple },
    { label: T.after.points, how: "explain", say: T.after.ask.points },
    { label: T.after.example, how: "explain", say: T.after.ask.example },
    { label: T.after.other, how: "explain", say: T.after.ask.other },
    { label: T.after.quiz, how: "test", say: T.after.ask.quiz },
  ] satisfies Way[];
  const iconBtn = "grid size-10 shrink-0 md:size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";

  return (
    <div
      className={cn("@container/disha flex h-full min-h-0 w-full bg-card", variant === "pane" && "overflow-hidden rounded-3xl shadow-soft", className)}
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
      {full && (userId || status === "loading") && !desk && (
        <aside className="hidden w-72 shrink-0 flex-col border-r border-border bg-muted/40 @4xl/disha:flex">
          {userId && <DishaHistory side locale={locale} labels={L} userId={userId} now={chatId} onNew={() => fresh()} onSync={syncAll} onOpen={openRow} onRemove={removeRow} onEmpty={() => fresh()} onAsk={(q) => void send(q)} />}
        </aside>
      )}
      <div className={cn("@container flex min-h-0 flex-col", desk ? "w-[25rem] shrink-0 border-r border-border @max-6xl/disha:hidden" : "min-w-0 flex-1")}>
      <div className={cn("flex shrink-0 items-center gap-0.5 px-1.5", full ? "min-h-14 sm:px-3" : "min-h-14 border-b border-border sm:min-h-13")}>
        {user && (
          <button type="button" onClick={() => (list ? closeList() : openList())} aria-pressed={!!list} title={T.menu.open} aria-label={T.menu.open} aria-expanded={!!list} className={cn(iconBtn, list && "bg-muted text-foreground", full && !desk && "@4xl/disha:hidden")}>
            <Menu className="size-5" />
          </button>
        )}
        <p className={cn("flex min-w-0 flex-1 items-center gap-2 text-[15px] font-bold", !user && "pl-2")}>
          <DishaFace className="size-7" dot={false} /> <span className="truncate">{temp ? T.temp.on : L.name}</span>
        </p>
        {!list && (empty || temp) && (
          <button type="button" aria-pressed={temp} onClick={() => fresh(!temp)} title={temp ? T.temp.off : T.temp.on} aria-label={temp ? T.temp.off : T.temp.on} className={cn(iconBtn, temp && "bg-foreground text-background hover:bg-foreground/85 hover:text-background")}>
            <MessageCircleDashed className="size-[18px]" />
          </button>
        )}
        {(msgs.length > 0 || list) && (
          <button type="button" onClick={() => fresh()} title={L.newChat} aria-label={L.newChat} className={cn(iconBtn, full && user && !desk && "@4xl/disha:hidden")}>
            <SquarePen className="size-[18px]" />
          </button>
        )}
        {onExpand && (
          <button type="button" onClick={onExpand} title={T.turn.expand} aria-label={T.turn.expand} className={iconBtn}>
            <Maximize2 className="size-4" />
          </button>
        )}
        {onMinimize && (
          <button type="button" onClick={onMinimize} title={L.minimize} aria-label={L.minimize} className={iconBtn}>
            <Minus className="size-[18px]" />
          </button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} title={L.close} aria-label={L.close} className={iconBtn}>
            <X className="size-[18px]" />
          </button>
        )}
      </div>

      {list && userId ? (
        <DishaMenu locale={locale} userId={userId} first={list}>
          <DishaHistory locale={locale} labels={L} userId={userId} now={chatId} onSync={syncAll} onOpen={openRow} onRemove={removeRow} onEmpty={() => fresh()} onAsk={(q) => (closeList(), void send(q))} />
        </DishaMenu>
      ) : (
        <div className={cn("flex min-h-0 flex-1 flex-col", full && empty && "justify-center pb-[8vh]", full && !chatId && "invisible")}>
          <div className={cn("relative flex min-h-0 flex-col", !(full && empty) && "flex-1")}>
          <div ref={log} role="log" aria-live="polite" aria-label={L.name} onScroll={onScroll} className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">
            <ul className={cn("flex min-h-full flex-col gap-6", empty && !full && "justify-center", full && "mx-auto max-w-3xl")}>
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
              {temp && (
                <li role="status" className="flex items-start gap-2.5 rounded-2xl border border-dashed border-border px-3.5 py-2.5 text-sm text-muted-foreground" data-disha-temp>
                  <MessageCircleDashed aria-hidden className="mt-0.5 size-4 shrink-0" /> {T.temp.note}
                </li>
              )}
              {empty && start?.closed && (
                <AgentBubble locale={locale} text={start.closed.text}>
                  {start.closed.why === "guest" && (
                    <Link href={`/${locale}/login?next=${encodeURIComponent(path)}`} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
                      <LogIn className="size-4" /> {L.login}
                    </Link>
                  )}
                  {start.closed.why === "off" && <Handoff locale={locale} labels={L} question="" transcript={[]} signedIn={!!user} />}
                </AgentBubble>
              )}
              {empty && !start?.closed && (
                <DishaStart
                  locale={locale}
                  name={user?.name.split(" ")[0] ?? null}
                  hello={start?.hello}
                  course={course}
                  weak={start?.weak ?? []}
                  starters={start?.starters ?? null}
                  onWeak={(q) => {
                    choose("test");
                    setText(q);
                  }}
                  onAsk={(q) => void send(q)}
                />
              )}
              {msgs.map((m, at) =>
                m.from === "user" ? (
                  <MyTurn
                    key={m.id}
                    m={m}
                    locale={locale}
                    labels={L}
                    last={m.id === lastAsked?.id}
                    onEdit={!busy && !m.pic && !m.photo && !m.code ? (q) => void send(q, msgs.slice(0, at), m.mode) : undefined}
                  />
                ) : (
                  <AgentBubble
                    key={m.id}
                    locale={locale}
                    inParts={m.id === newest}
                    text={m.error ? (ownSay(locale, m.error) ?? L.errors[m.error as keyof typeof L.errors]) : m.text}
                    failed={!!m.error}
                    head={
                      !m.error && (m.job || msgs[at - 1]?.from === "user") ? (
                        <DishaHeard locale={locale} job={m.job} mode={modeAt(msgs[at - 1])} modes={L.modes} onChange={m.id === last?.id && !busy ? redo : undefined} />
                      ) : undefined
                    }
                    onRetry={m.error && !m.error.startsWith("own_") && !["quota", "limit", "exam", "pro"].includes(m.error) && m.id === last?.id ? () => void send(lastQuestion, msgs.slice(0, -2), [...msgs].reverse().flatMap((x) => (x.from === "user" ? [x.mode] : []))[0]) : undefined}
                    retry={L.retry}
                  >
                    <OwnMark show={!!m.own} lang={locale} />
                    {m.error?.startsWith("own_") && (
                      <Link href={`/${locale}/account?tab=ai`} className="mt-2 inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 text-sm font-semibold">
                        {ownText(locale).settings}
                      </Link>
                    )}
                    {m.error === "limit" && (
                      <Link href={`/${locale}/account?tab=usage`} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-semibold">
                        {T.offer.settings}
                      </Link>
                    )}
                    {(m.error === "pro" || m.error === "quota") && (
                      <Link href={m.error === "pro" ? `/${locale}/courses/${(KIT_LIST.find((k) => insideKit(k, window.location.pathname)) ?? KIT_LIST[0]).slug}` : `/${locale}/pricing?back=${encodeURIComponent(window.location.pathname)}#packs`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                        <Sparkles className="size-4" /> {L.plans}
                      </Link>
                    )}
                    {m.skill && user ? (
                      <DishaSkill part={m.skill} locale={locale} now={m.id === newest} onAsk={(q) => void send(q)} onDesk={(k) => toTool(k)} onPart={(skill) => said(m.id, { skill })} />
                    ) : (
                      m.cards && m.cards.length > 0 && <FoundCards cards={m.cards} />
                    )}
                    {m.offer && m.id === last?.id && !busy && <DishaOffer locale={locale} offer={m.offer} onYes={(allow) => agree(m, allow)} />}
                    {user && m.id === last?.id && !busy && (m.offer || OWN_MAY.includes(m.error ?? "")) && <DishaOwn locale={locale} add={m.error === "quota"} onYes={() => agree(m, "once", true)} />}
                    {m.sources && m.sources.length > 0 && (
                      <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="font-semibold">{L.sources}</span>
                        {m.sources.map((s) => (
                          <Link key={s.path} href={s.path} className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border border-border px-3 font-medium transition hover:bg-muted hover:text-foreground">
                            <FileText aria-hidden className="size-3.5 shrink-0" /> <span className="truncate">{s.title}</span>
                          </Link>
                        ))}
                      </p>
                    )}
                    {m.login && !user && (
                      <Link href={`/${locale}/login?next=${encodeURIComponent(path)}`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                        <LogIn className="size-4" /> {L.login}
                      </Link>
                    )}
                    {hintNow(m) && (
                      <div className="mt-3 flex flex-wrap gap-2" data-disha-next>
                        {([[T.hint.next, "hint"], [T.hint.lost, "hint"], [T.hint.answer, "solve"]] as const).map(([label, how]) => (
                          <button key={label} type="button" onClick={() => void send(label, undefined, how)} className={chip}>
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                    {!m.error && !m.offer && (m.ref || m.receipt || m.of) && (
                      <AnswerBar
                        locale={locale}
                        lang={/[\u0980-\u09ff]/.test(m.text) ? "bn" : "en"}
                        answer={{ ref: m.ref, receipt: m.receipt, text: m.text, said: m.said, reported: m.reported }}
                        question={msgs[at - 1]?.text ?? ""}
                        before={history(msgs.slice(0, Math.max(0, at - 1)), 4).map((h) => ({ ...h, text: h.text.slice(0, 1500) }))}
                        signedIn={!!user}
                        ways={follows(m) && !hintNow(m) ? ways : undefined}
                        onWay={(w) => void send(w.say, undefined, w.how)}
                        cost={m.cost}
                        onSaid={(v) => said(m.id, v)}
                      />
                    )}
                    {m.handoff && m.id === last?.id && <Handoff locale={locale} labels={L} question={lastQuestion} transcript={history(msgs, 12).map((h) => ({ ...h, text: h.text.slice(0, 1500) }))} signedIn={!!user} />}
                  </AgentBubble>
                ),
              )}
              {busy && (
                <li className="flex items-center gap-3.5" aria-label={L.typing}>
                  <DishaFace className="size-8 animate-pulse motion-reduce:animate-none" dot={false} />
                  <span className="nd-shimmer text-[15px] font-medium" data-disha-step={step}>
                    {T.steps[step]}
                  </span>
                </li>
              )}
            </ul>
          </div>
          {away && (
            <button type="button" onClick={() => log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" })} aria-label={T.turn.down} title={T.turn.down} className="animate-pop-in absolute bottom-3 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full border border-border bg-card shadow-float">
              <ArrowDown className="size-[18px]" />
            </button>
          )}
          </div>

          <div className={cn("w-full shrink-0 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]", full && "mx-auto max-w-[50rem]")}>
            {stands && userId && (
              <p className="mb-2 flex flex-wrap items-center gap-x-1.5 px-1 text-xs text-muted-foreground" data-disha-stands={stands.by}>
                <Coins aria-hidden className="size-3.5" /> {standsText(stands, locale)}
                <span aria-hidden>·</span>
                <button type="button" onClick={() => openList("settings")} className="min-h-8 font-semibold text-foreground underline underline-offset-2">
                  {creditText(locale).stands.change}
                </button>
              </p>
            )}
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
              className="rounded-[1.6rem] border border-border bg-card p-1.5 shadow-[0_2px_14px_rgb(0_0_0/0.06)] transition focus-within:border-foreground/30 dark:shadow-none"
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
                className="block max-h-52 min-h-11 w-full resize-none bg-transparent px-3 py-2 text-base leading-relaxed outline-none placeholder:text-muted-foreground"
              />
              <div className="flex items-center gap-1">
                <DishaAttach
                  locale={locale}
                  photos={!!user}
                  room={QUESTION_MAX}
                  onPdf={(f) => {
                    setPdf(f);
                    setPhoto(null);
                  }}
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
                  <button type="button" onClick={() => (setText("/"), box.current?.focus())} aria-label={T.slash.title} title={`${T.slash.title} (/)`} className="grid size-11 shrink-0 place-items-center rounded-full text-lg font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground">
                    /
                  </button>
                )}
                <VoiceButton
                  className="ml-auto size-11 shrink-0 rounded-full"
                  label={L.voice}
                  onStart={() => (voiceBase.current = text.trim())}
                  onText={(t) => setText(voiceBase.current ? `${voiceBase.current} ${t}` : t)}
                  onError={(code) => setNote(!code ? null : code === "not-allowed" || code === "service-not-allowed" ? L.voiceDenied : code === "no-speech" ? L.voiceNoSpeech : L.voiceFailed)}
                />
                {/* Two buttons, not one that changes: turned into "submit" while it is being pressed, Stop would send the question again. */}
                {busy ? (
                  <button key="stop" type="button" onClick={() => waiting.current?.abort()} aria-label={T.stop} title={T.stop} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition active:scale-95">
                    <Square className="size-4 fill-current" />
                  </button>
                ) : (
                  <button key="send" type="submit" disabled={listed || !chatId || (!text.trim() && !photo && !ctx?.code)} aria-label={L.send} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition active:scale-95 disabled:opacity-30">
                    <ArrowUp className="size-5" />
                  </button>
                )}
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
        </div>
      )}
      {dialog}
      </div>
      {desk && chat && <DishaDesk lang={locale} desk={desk} who={userId} onOpen={chat.openDesk} onStay={chat.stayDesk} onLeave={chat.leave} onClose={chat.closeDesk} className="flex-1" />}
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
