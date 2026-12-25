"use client";

import { ArrowLeft, Ban, BadgeCheck, Check, CheckCheck, EyeOff, Flag, Loader2, MoreVertical, SendHorizontal, ShieldCheck, UserRound } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { blockMember, hideDirectConversation, markConversationRead, sendDirectMessage } from "@/app/actions/messages";
import { useLive, useLiveEvent } from "@/components/live/live-provider";
import { openReport } from "@/components/report/report-dialog";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import type { ThreadMessage } from "@/lib/messages";
import { cn } from "@/lib/utils";

import { SENT_EVENT, type SentDetail } from "./chat-list";
import { clock, dayKey, dayLabel } from "./time";
import { TextHint } from "@/components/moderation/text-hint";

type L = Dict["messages"];
type Msg = ThreadMessage & { pending?: boolean };
type Other = { id: string; name: string; image: string | null; verifiedTutor: boolean; staff: boolean };
export type ThreadData = {
  id: string;
  other: Other;
  profileHref: string;
  initial: ThreadMessage[];
  hasMore: boolean;
  problem: string | null;
  iBlocked: boolean;
  minor: boolean;
  otherReadAt: string | null;
};

const GROUP_MS = 5 * 60_000;
const merge = (a: Msg[], b: Msg[]) => {
  const seen = new Set(a.map((m) => m.id));
  return [...a, ...b.filter((m) => !seen.has(m.id))].sort((x, y) => x.at.localeCompare(y.at));
};

/**
 * One conversation, Messenger-style. `page`: full screen on phones, the right pane of /messages on wide
 * screens. `sheet` and `window`: inside the chat popup (chat-dock.tsx) — full screen on phones, a docked
 * window on computers; `onBack` / `onClose` / `onChanged` replace page navigation there.
 * New messages, "seen" and typing arrive over the live socket; without it the thread polls slowly.
 */
export function ChatThread({
  id,
  other,
  profileHref,
  initial,
  hasMore: more,
  problem,
  iBlocked,
  minor,
  otherReadAt: readAt,
  locale,
  L,
  variant = "page",
  onBack,
  onClose,
  onChanged,
  actions,
}: {
  id: string;
  other: Other;
  profileHref: string;
  initial: ThreadMessage[];
  hasMore: boolean;
  problem: string | null;
  iBlocked: boolean;
  minor: boolean;
  otherReadAt: string | null;
  locale: Locale;
  L: L;
  variant?: "page" | "sheet" | "window";
  onBack?: () => void;
  onClose?: () => void;
  onChanged?: () => void;
  actions?: ReactNode;
}) {
  const router = useRouter();
  const { connected, send: sendLive } = useLive();
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [hasMore, setHasMore] = useState(more);
  const [otherReadAt, setOtherReadAt] = useState(readAt);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [typingUntil, setTypingUntil] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const typedAt = useRef(0);
  const unreadWhileHidden = useRef(false);
  const last = msgs.filter((m) => !m.pending).at(-1)?.at;

  // Keep the newest message in view unless the reader scrolled up.
  useEffect(() => {
    const el = box.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs, typingUntil]);

  const markRead = useCallback(() => {
    if (document.visibilityState !== "visible") {
      unreadWhileHidden.current = true;
      return;
    }
    unreadWhileHidden.current = false;
    void markConversationRead(id).catch(() => {});
  }, [id]);

  useEffect(() => {
    const on = () => document.visibilityState === "visible" && unreadWhileHidden.current && markRead();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, [markRead]);

  useLiveEvent((e) => {
    if (e.c !== id) return;
    if (e.t === "msg") {
      setMsgs((m) => merge(m, [e.m as Msg]));
      setTypingUntil(0);
      markRead();
    } else if (e.t === "read") setOtherReadAt(String(e.at));
    else if (e.t === "typing" && e.from === other.id && !iBlocked) setTypingUntil(Date.now() + 4000);
  });

  // "typing…" ends by itself.
  useEffect(() => {
    if (!typingUntil) return;
    const t = setTimeout(() => setTypingUntil(0), Math.max(0, typingUntil - Date.now()));
    return () => clearTimeout(t);
  }, [typingUntil]);

  // Fallback when the live socket is down: poll every 15 s while visible.
  useEffect(() => {
    if (connected) return;
    const poll = async () => {
      if (document.visibilityState !== "visible") return;
      const res = await fetch(`/api/messages/${id}${last ? `?after=${encodeURIComponent(last)}` : ""}`, { cache: "no-store" }).catch(() => null);
      if (!res?.ok) return;
      const r = (await res.json()) as { messages: ThreadMessage[]; otherReadAt: string | null };
      if (r.messages.length) setMsgs((m) => merge(m, r.messages));
      setOtherReadAt(r.otherReadAt);
    };
    const t = setInterval(poll, 15_000);
    return () => clearInterval(t);
  }, [connected, id, last]);

  const older = async () => {
    const first = msgs[0]?.at;
    const el = box.current;
    if (!first || !el) return;
    const fromBottom = el.scrollHeight - el.scrollTop;
    stick.current = false;
    const res = await fetch(`/api/messages/${id}?before=${encodeURIComponent(first)}`, { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return;
    const r = (await res.json()) as { messages: ThreadMessage[] };
    setHasMore(r.messages.length >= 60);
    setMsgs((m) => merge(r.messages, m));
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight - fromBottom;
    });
  };

  const send = async () => {
    const text = body.trim();
    if (!text || problem) return;
    const temp: Msg = { id: `tmp-${Date.now()}`, mine: true, body: text, at: new Date().toISOString(), pending: true };
    stick.current = true;
    setBody("");
    setError(null);
    setMsgs((m) => [...m, temp]);
    input.current?.focus();
    const r = await sendDirectMessage(id, text, locale).catch(() => ({ error: L.errors.error }) as { error: string });
    if ("ok" in r && r.ok) {
      setMsgs((m) => merge(m.filter((x) => x.id !== temp.id), [r.message]));
      window.dispatchEvent(new CustomEvent<SentDetail>(SENT_EVENT, { detail: { c: id, body: text, at: r.message.at } }));
    } else {
      setMsgs((m) => m.filter((x) => x.id !== temp.id));
      setBody(text);
      setError((r as { error: string }).error);
    }
  };

  const block = async (on: boolean) => {
    setBusy(true);
    await blockMember(other.id, on, locale).catch(() => null);
    setBusy(false);
    setConfirm(false);
    if (onChanged) onChanged();
    else router.refresh();
  };

  const seenAt = otherReadAt ? new Date(otherReadAt).getTime() : 0;
  const lastMine = [...msgs].reverse().find((m) => m.mine && !m.pending);
  const typing = typingUntil > 0;
  const status = typing ? L.typing : other.staff ? L.staff : other.verifiedTutor ? L.verifiedTutor : null;
  const menuItem = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-muted";

  return (
    <div
      className={cn(
        "flex flex-col bg-card",
        variant === "page" && "fixed inset-0 z-50 h-dvh md:static md:z-auto md:h-full md:overflow-hidden md:rounded-3xl md:shadow-soft",
        variant !== "page" && "h-full min-h-0 overflow-hidden",
      )}
    >
      {/* Top bar */}
      <header className={cn("flex items-center gap-1.5 border-b border-border", variant === "window" ? "px-1.5 py-1.5" : "px-2 py-2 sm:px-3")}>
        {onBack ? (
          <button type="button" onClick={onBack} aria-label={L.back} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted">
            <ArrowLeft className="size-5" />
          </button>
        ) : (
          variant === "page" && (
            <Link href={`/${locale}/messages`} aria-label={L.back} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted md:hidden">
              <ArrowLeft className="size-5" />
            </Link>
          )
        )}
        <Link href={profileHref} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-1.5 py-1 hover:bg-muted/60">
          <UserAvatar name={other.name} image={other.image} className={variant === "window" ? "size-9" : "size-10"} />
          <span className="min-w-0">
            <span className="flex items-center gap-1 truncate font-bold leading-tight">
              <span className="truncate">{other.name}</span>
              {(other.verifiedTutor || other.staff) && <BadgeCheck className="size-4 shrink-0 text-verified" aria-hidden />}
            </span>
            {status && <span className={cn("block truncate text-xs", typing ? "font-medium text-success" : "text-muted-foreground")}>{status}</span>}
          </span>
        </Link>
        <div className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-label={L.more} aria-expanded={menu} className="grid size-10 place-items-center rounded-full hover:bg-muted">
            <MoreVertical className="size-5" />
          </button>
          {menu && (
            <>
              <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setMenu(false)} />
              <div className="animate-menu-in absolute right-0 top-11 z-20 w-60 rounded-2xl border border-border bg-card p-1.5 shadow-float">
                <Link href={profileHref} className={menuItem}>
                  <UserRound className="size-4" /> {L.profile}
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    setMenu(false);
                    await hideDirectConversation(id, locale).catch(() => null);
                    if (onClose) {
                      onClose();
                      onChanged?.();
                    } else {
                      router.push(`/${locale}/messages`);
                      router.refresh();
                    }
                  }}
                  className={menuItem}
                >
                  <EyeOff className="size-4" /> {L.hide}
                </button>
                {iBlocked ? (
                  <button type="button" disabled={busy} onClick={() => (setMenu(false), block(false))} className={menuItem}>
                    <Ban className="size-4" /> {L.unblock}
                  </button>
                ) : (
                  <button type="button" onClick={() => (setMenu(false), setConfirm(true))} className={cn(menuItem, "text-danger")}>
                    <Ban className="size-4" /> {L.block}
                  </button>
                )}
                <button type="button" onClick={() => (setMenu(false), openReport({ type: "user", id: other.id }))} className={cn(menuItem, "text-danger")}>
                  <Flag className="size-4" /> {L.report}
                </button>
              </div>
            </>
          )}
        </div>
        {actions}
      </header>

      {/* Messages */}
      <div
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className={cn("nd-scroll-thin flex min-h-0 flex-1 flex-col overflow-y-auto bg-background py-3", variant === "window" ? "px-2.5" : "px-3 sm:px-5")}
        aria-live="polite"
      >
        <p className="mx-auto mb-3 flex max-w-md items-start gap-2 rounded-2xl bg-warning-soft px-3.5 py-2.5 text-xs leading-relaxed">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
          <span>
            {L.safetyShort} {minor && L.safetyMinor}
          </span>
        </p>
        {hasMore && (
          <button type="button" onClick={older} className="mx-auto mb-3 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-muted-foreground shadow-soft hover:text-foreground">
            {L.older}
          </button>
        )}
        {msgs.length === 0 && <p className="m-auto max-w-xs text-center text-sm text-muted-foreground">{L.noMessages}</p>}
        {msgs.map((m, i) => {
          const prev = msgs[i - 1];
          const next = msgs[i + 1];
          const t = new Date(m.at).getTime();
          const newDay = !prev || dayKey(prev.at) !== dayKey(m.at);
          const first = newDay || !prev || prev.mine !== m.mine || t - new Date(prev.at).getTime() > GROUP_MS;
          const lastInGroup = !next || next.mine !== m.mine || new Date(next.at).getTime() - t > GROUP_MS || dayKey(next.at) !== dayKey(m.at);
          const seen = m.mine && !m.pending && seenAt >= t;
          return (
            <div key={m.id} className={cn("flex flex-col", first ? "mt-2.5" : "mt-0.5")}>
              {newDay && <p className="my-3 self-center rounded-full bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">{dayLabel(m.at, locale, L)}</p>}
              <div className={cn("flex max-w-[82%] flex-col", variant !== "window" && "sm:max-w-[68%]", m.mine ? "items-end self-end" : "items-start self-start")}>
                <button
                  type="button"
                  disabled={m.mine}
                  onClick={() => setPicked(picked === m.id ? null : m.id)}
                  className={cn(
                    "whitespace-pre-wrap break-words px-3.5 py-2 text-left text-[15px] leading-relaxed transition",
                    m.mine ? "bg-primary text-primary-foreground" : "bg-card text-foreground shadow-soft",
                    m.mine ? cn("rounded-[1.2rem]", !first && "rounded-tr-md", !lastInGroup && "rounded-br-md") : cn("rounded-[1.2rem]", !first && "rounded-tl-md", !lastInGroup && "rounded-bl-md"),
                    m.pending && "opacity-70",
                  )}
                >
                  {m.body}
                </button>
                {lastInGroup && (
                  <span className="mt-1 flex items-center gap-1 px-1.5 text-[11px] text-muted-foreground">
                    {clock(m.at, locale)}
                    {m.mine &&
                      (m.pending ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : seen ? (
                        <CheckCheck className="size-3.5 text-verified" aria-label={L.seen} />
                      ) : (
                        <Check className="size-3.5" aria-label={L.sent} />
                      ))}
                    {m.mine && m.id === lastMine?.id && seen && <span className="font-medium">· {L.seen}</span>}
                  </span>
                )}
                {picked === m.id && !m.mine && (
                  <button
                    type="button"
                    onClick={() => {
                      setPicked(null);
                      openReport({ type: "message", id: m.id });
                    }}
                    className="mt-1 inline-flex items-center gap-1 px-1.5 text-xs font-semibold text-danger"
                  >
                    <Flag className="size-3.5" /> {L.report}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {typing && (
          <div className="mt-2.5 flex self-start rounded-[1.2rem] bg-card px-4 py-3 shadow-soft" aria-label={L.typing}>
            <span className="flex gap-1">
              {[0, 150, 300].map((d) => (
                <span key={d} className="size-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${d}ms` }} />
              ))}
            </span>
          </div>
        )}
      </div>

      {/* Composer */}
      {problem ? (
        <p className="border-t border-border px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-sm text-muted-foreground">{problem}</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="border-t border-border px-2.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-3"
        >
          {error && <p className="px-2 pb-2 text-sm text-danger">{error}</p>}
          <TextHint text={body} surface="message" className="mb-2" />
          <div className="flex items-end gap-2">
            <textarea
              ref={input}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                if (connected && e.target.value && Date.now() - typedAt.current > 3000) {
                  typedAt.current = Date.now();
                  sendLive({ t: "typing", c: id, to: other.id });
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder={L.placeholder}
              aria-label={L.placeholder}
              className="max-h-36 min-h-11 flex-1 resize-none rounded-[1.4rem] bg-muted px-4 py-2.5 text-[15px] leading-relaxed outline-none [field-sizing:content] focus:ring-2 focus:ring-ring"
            />
            <button disabled={!body.trim()} aria-label={L.send} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition active:scale-95 disabled:opacity-40">
              <SendHorizontal className="size-5" />
            </button>
          </div>
        </form>
      )}

      <Overlay open={confirm} onClose={() => setConfirm(false)} side="center" closeLabel={L.cancel} z={95}>
        <div className="p-6 sm:p-7">
          <span className="grid size-14 place-items-center rounded-2xl bg-muted">
            <Ban className="size-6" />
          </span>
          <h2 className="mt-5 text-xl font-bold">{L.blockTitle.replace("{name}", other.name)}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{L.blockText}</p>
          <div className="mt-7 flex justify-end gap-2.5">
            <button type="button" onClick={() => setConfirm(false)} className="rounded-2xl border border-border px-5 py-3 text-sm font-semibold transition hover:bg-muted">
              {L.cancel}
            </button>
            <button type="button" disabled={busy} onClick={() => block(true)} className="rounded-2xl bg-danger px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60">
              {busy ? "…" : L.block}
            </button>
          </div>
        </div>
      </Overlay>
    </div>
  );
}
