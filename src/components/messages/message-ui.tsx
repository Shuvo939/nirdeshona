"use client";

import { Ban, EyeOff, Flag, Loader2, MessageCircle, SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { blockMember, hideDirectConversation, openConversation, saveMessagesFrom, sendDirectMessage } from "@/app/actions/messages";
import { openLogin } from "@/components/auth/login-dialog";
import { openReport } from "@/components/report/report-dialog";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import type { ThreadMessage } from "@/lib/messages";
import { cn } from "@/lib/utils";

type L = Dict["messages"];

/** "Message" button on tutor pages, profiles and tuition applicants: opens (or starts) the conversation. */
export function MessageButton({ to, locale, L, signedIn, className, compact }: { to: string; locale: Locale; L: L; signedIn: boolean; className?: string; compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (!signedIn) return openLogin();
          setBusy(true);
          setError(null);
          const r = await openConversation(to, locale).catch(() => ({ error: L.errors.error }) as { error: string });
          if ("ok" in r && r.ok) router.push(`/${locale}/messages/${r.id}`);
          else {
            setBusy(false);
            setError((r as { error: string }).error);
          }
        }}
        className={cn(
          compact
            ? "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-semibold transition hover:bg-muted"
            : "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold transition hover:bg-muted",
          "disabled:opacity-60",
          className,
        )}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
        {L.message}
      </button>
      {error && <p className="max-w-sm text-xs leading-relaxed text-danger">{error}</p>}
    </div>
  );
}

const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));
/** "রাত ২:২৫" in Bangla (the bn-BD locale prints a Latin AM/PM), "14:25" in English. */
function clock(iso: string, locale: Locale) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  if (locale !== "bn") return `${String(h).padStart(2, "0")}:${m}`;
  const part = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকেল" : h < 20 ? "সন্ধ্যা" : "রাত";
  return `${part} ${formatNumber(`${h % 12 || 12}:${m}`, locale)}`;
}

function dayLabel(iso: string, locale: Locale, L: L) {
  const k = dayKey(iso);
  const now = Date.now();
  if (k === dayKey(new Date(now).toISOString())) return L.today;
  if (k === dayKey(new Date(now - 86_400_000).toISOString())) return L.yesterday;
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

const merge = (a: ThreadMessage[], b: ThreadMessage[]) => {
  const seen = new Set(a.map((m) => m.id));
  return [...a, ...b.filter((m) => !seen.has(m.id))].sort((x, y) => x.at.localeCompare(y.at));
};

/** The open conversation: messages (polled every few seconds while visible) and the composer. */
export function Thread({
  id,
  initial,
  hasMore: more,
  problem,
  locale,
  L,
}: {
  id: string;
  initial: ThreadMessage[];
  hasMore: boolean;
  problem: string | null;
  locale: Locale;
  L: L;
}) {
  const [msgs, setMsgs] = useState(initial);
  const [hasMore, setHasMore] = useState(more);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const last = msgs.at(-1)?.at;

  const poll = useCallback(async () => {
    if (document.visibilityState !== "visible") return;
    const res = await fetch(`/api/messages/${id}${last ? `?after=${encodeURIComponent(last)}` : ""}`, { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return;
    const { messages } = (await res.json()) as { messages: ThreadMessage[] };
    if (messages.length) setMsgs((m) => merge(m, messages));
  }, [id, last]);

  useEffect(() => {
    const t = window.setInterval(poll, 6000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [poll]);

  // Keep the view at the newest message unless the reader scrolled up.
  useEffect(() => {
    const el = box.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const older = async () => {
    const first = msgs[0]?.at;
    if (!first) return;
    const el = box.current;
    const fromBottom = el ? el.scrollHeight - el.scrollTop : 0;
    stick.current = false;
    const res = await fetch(`/api/messages/${id}?before=${encodeURIComponent(first)}`, { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return;
    const { messages } = (await res.json()) as { messages: ThreadMessage[] };
    setHasMore(messages.length >= 60);
    setMsgs((m) => merge(messages, m));
    requestAnimationFrame(() => {
      if (el) el.scrollTop = el.scrollHeight - fromBottom;
    });
  };

  const send = async () => {
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    const r = await sendDirectMessage(id, text, locale).catch(() => ({ error: L.errors.error }) as { error: string });
    setBusy(false);
    if ("ok" in r && r.ok) {
      stick.current = true;
      setBody("");
      setMsgs((m) => merge(m, [r.message]));
    } else setError((r as { error: string }).error);
  };

  return (
    <div className="flex flex-col">
      <div
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex h-[58dvh] min-h-72 flex-col gap-1.5 overflow-y-auto px-4 py-4 sm:px-6"
        aria-live="polite"
      >
        {hasMore && (
          <button type="button" onClick={older} className="mx-auto mb-2 rounded-full bg-muted px-4 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
            {L.older}
          </button>
        )}
        {msgs.length === 0 && <p className="m-auto max-w-xs text-center text-sm text-muted-foreground">{L.noMessages}</p>}
        {msgs.map((m, i) => {
          const sep = i === 0 || dayKey(m.at) !== dayKey(msgs[i - 1].at);
          return (
            <div key={m.id} className="flex flex-col">
              {sep && <p className="my-3 self-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{dayLabel(m.at, locale, L)}</p>}
              <div className={cn("flex max-w-[85%] flex-col gap-0.5 sm:max-w-[70%]", m.mine ? "self-end items-end" : "self-start items-start")}>
                <button
                  type="button"
                  disabled={m.mine}
                  onClick={() => setPicked(picked === m.id ? null : m.id)}
                  className={cn(
                    "whitespace-pre-wrap break-words rounded-3xl px-4 py-2.5 text-left text-[15px] leading-relaxed",
                    m.mine ? "rounded-br-lg bg-primary text-primary-foreground" : "rounded-bl-lg bg-muted text-foreground",
                  )}
                >
                  {m.body}
                </button>
                <span className="px-2 text-[11px] text-muted-foreground">{clock(m.at, locale)}</span>
                {picked === m.id && !m.mine && (
                  <button
                    type="button"
                    onClick={() => {
                      setPicked(null);
                      openReport({ type: "message", id: m.id });
                    }}
                    className="inline-flex items-center gap-1 px-2 text-xs font-semibold text-danger"
                  >
                    <Flag className="size-3.5" /> {L.report}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-end gap-2 border-t border-border p-3 sm:p-4"
      >
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
              e.preventDefault();
              void send();
            }
          }}
          disabled={!!problem}
          rows={1}
          maxLength={2000}
          placeholder={L.placeholder}
          aria-label={L.placeholder}
          className="max-h-40 min-h-11 flex-1 resize-none rounded-3xl bg-muted px-4 py-2.5 text-[15px] leading-relaxed outline-none [field-sizing:content] focus:ring-2 focus:ring-ring disabled:opacity-60"
        />
        <button
          disabled={busy || !body.trim() || !!problem}
          aria-label={L.send}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition disabled:opacity-40"
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <SendHorizontal className="size-5" />}
        </button>
      </form>
      {(problem || error) && <p className="px-4 pb-3 text-sm text-danger sm:px-5">{problem || error}</p>}
    </div>
  );
}

/** Block / unblock and remove-from-list for one conversation. */
export function ThreadActions({ id, otherId, otherName, iBlocked, locale, L }: { id: string; otherId: string; otherName: string; iBlocked: boolean; locale: Locale; L: L }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const btn = "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50";
  const block = async (on: boolean) => {
    setBusy(true);
    await blockMember(otherId, on, locale).catch(() => null);
    setBusy(false);
    setConfirm(false);
    router.refresh();
  };
  return (
    <div className="flex flex-wrap items-center gap-1">
      {iBlocked ? (
        <button type="button" disabled={busy} onClick={() => block(false)} className={btn}>
          <Ban className="size-4" /> {L.unblock}
        </button>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className={cn(btn, "hover:text-danger")}>
          <Ban className="size-4" /> {L.block}
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        title={L.hideText}
        onClick={async () => {
          setBusy(true);
          await hideDirectConversation(id, locale).catch(() => null);
          router.push(`/${locale}/messages`);
        }}
        className={btn}
      >
        <EyeOff className="size-4" /> {L.hide}
      </button>
      <Overlay open={confirm} onClose={() => setConfirm(false)} side="center" closeLabel={L.cancel} z={95}>
        <div className="p-6 sm:p-7">
          <span className="grid size-14 place-items-center rounded-2xl bg-muted">
            <Ban className="size-6" />
          </span>
          <h2 className="mt-5 text-xl font-bold">{L.blockTitle.replace("{name}", otherName)}</h2>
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

/** "Who can message me" and the blocked list. */
export function MessageSettings({ value, blocked, locale, L }: { value: string; blocked: { id: string; name: string }[]; locale: Locale; L: L }) {
  const router = useRouter();
  const [v, setV] = useState(value);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const keys = ["all", "tutors", "none"] as const;
  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-bold">{L.settings}</legend>
        {keys.map((k) => (
          <label key={k} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition", v === k ? "border-foreground" : "border-border hover:bg-muted")}>
            <input
              type="radio"
              name="from"
              value={k}
              checked={v === k}
              onChange={async () => {
                setV(k);
                setNote(null);
                const r = await saveMessagesFrom(k, locale).catch(() => null);
                setNote(r && "ok" in r && r.ok ? L.saved : L.errors.error);
              }}
              className="accent-[var(--foreground)]"
            />
            {L.from[k]}
          </label>
        ))}
        <p className="text-xs leading-relaxed text-muted-foreground">{L.fromHint}</p>
        {note && <p className="text-sm font-medium">{note}</p>}
      </fieldset>
      <section>
        <h2 className="mb-2 font-bold">
          {L.blockedList} {blocked.length > 0 && <span className="text-muted-foreground">({formatNumber(blocked.length, locale)})</span>}
        </h2>
        {blocked.length ? (
          <ul className="divide-y divide-border">
            {blocked.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-medium">{b.name}</span>
                <button
                  type="button"
                  disabled={busy === b.id}
                  onClick={async () => {
                    setBusy(b.id);
                    await blockMember(b.id, false, locale).catch(() => null);
                    setBusy(null);
                    router.refresh();
                  }}
                  className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {L.unblock}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{L.noBlocked}</p>
        )}
      </section>
    </div>
  );
}
