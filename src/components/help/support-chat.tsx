"use client";

import { ArrowUp, ChevronRight, LifeBuoy, Loader2, LogIn, Maximize2, Minus, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

type A = Dict["help"]["agent"];
type Card = { title: string; href: string; sub?: string | null };
type Reply = { lang: "bn" | "en"; text: string; cards?: Card[]; suggestions: string[]; handoff?: boolean; login?: boolean };
type Msg = { id: number; from: "user"; text: string } | { id: number; from: "agent"; text: string; cards?: Card[]; suggestions?: string[]; handoff?: boolean; login?: boolean; failed?: string };

const STORE = "nd.help.chat.v1";

/** A short, natural pause before Sathi's reply appears: longer answers take a little longer to "type". */
const typingDelay = (text: string, started: number) => Math.max(0, Math.min(1600, 450 + text.length * 4) - (Date.now() - started));

function Avatar({ name, small }: { name: string; small?: boolean }) {
  return (
    <span aria-hidden className={cn("relative grid shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground", small ? "size-8 text-sm" : "size-11 text-lg")}>
      {name.slice(0, 1)}
      <span className={cn("absolute bottom-0 right-0 rounded-full border-2 border-card bg-success", small ? "size-2.5" : "size-3")} />
    </span>
  );
}

/**
 * The help centre's chat with Sathi (POST /api/help/agent). The conversation lives in this tab
 * (sessionStorage) and is sent along only when the reader passes the question to the team.
 */
export function SupportChat({
  locale,
  labels: L,
  initial,
  variant = "page",
  onMinimize,
  onClose,
}: {
  locale: "bn" | "en";
  labels: A;
  initial?: string;
  /** "popup": fills its floating window (SathiDock), with minimise and close in the header. */
  variant?: "page" | "popup";
  onMinimize?: () => void;
  onClose?: () => void;
}) {
  const { user } = useAccount();
  const intro = user ? L.introUser.replace("{name}", user.name.split(" ")[0]) : L.intro;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const seq = useRef(1);
  const log = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const started = useRef(false);

  // Restore this tab's conversation, then send a question passed in the link (?q=).
  // The page and the popup share it, so a chat started in one continues in the other.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let saved: Msg[] = [];
    try {
      saved = JSON.parse(sessionStorage.getItem(STORE) ?? "[]") as Msg[];
    } catch {}
    seq.current = Math.max(0, ...saved.map((m) => m.id)) + 1;
    queueMicrotask(() => {
      setMsgs(saved);
      if (initial) void send(initial, saved);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-40)));
    } catch {}
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  const history = (list: Msg[]) =>
    list
      .filter((m) => !(m.from === "agent" && m.failed))
      .slice(-8)
      .map((m) => ({ role: m.from === "user" ? ("user" as const) : ("agent" as const), text: m.text.slice(0, 1500) }));

  async function send(q: string, base?: Msg[]) {
    q = q.trim();
    if (!q || busy) return;
    const before = base ?? msgs;
    const mine: Msg = { id: seq.current++, from: "user", text: q.slice(0, 600) };
    setMsgs([...before, mine]);
    setText("");
    setBusy(true);
    const t0 = Date.now();
    try {
      const res = await fetch("/api/help/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: q.slice(0, 600), locale, history: history(before) }),
      });
      if (res.status === 429) throw new Error("slow");
      if (!res.ok) throw new Error("error");
      const r = (await res.json()) as Reply;
      await new Promise((ok) => setTimeout(ok, typingDelay(r.text, t0)));
      setMsgs((m) => [...m, { id: seq.current++, from: "agent", text: r.text, cards: r.cards, suggestions: r.suggestions, handoff: r.handoff, login: r.login }]);
    } catch (e) {
      setMsgs((m) => [...m, { id: seq.current++, from: "agent", text: "", failed: e instanceof Error && e.message === "slow" ? L.slow : L.error }]);
    } finally {
      setBusy(false);
      box.current?.focus();
    }
  }

  const reset = () => {
    setMsgs([]);
    sessionStorage.removeItem(STORE);
    box.current?.focus();
  };

  const last = msgs[msgs.length - 1];
  const lastQuestion = [...msgs].reverse().find((m) => m.from === "user")?.text ?? "";

  return (
    <div
      className={cn(
        "flex w-full flex-col bg-card",
        variant === "popup" ? "h-full" : "mx-auto h-[calc(100dvh-4rem)] max-w-3xl sm:my-4 sm:h-[calc(100dvh-6rem)] sm:rounded-3xl sm:shadow-soft",
      )}
    >
      {/* Who you're talking to */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Avatar name={L.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold leading-tight">
            {L.name} <span className="font-medium text-muted-foreground">· {L.role}</span>
          </p>
          <p className="truncate text-xs text-success">{L.status}</p>
        </div>
        {msgs.length > 0 && (
          <button type="button" onClick={reset} title={L.newChat} aria-label={L.newChat} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
            <RotateCcw className="size-[18px]" />
          </button>
        )}
        {variant === "popup" && (
          <>
            <Link href={`/${locale}/help/ask`} onClick={onMinimize} title={L.fullPage} aria-label={L.fullPage} className="hidden size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground sm:grid">
              <Maximize2 className="size-[17px]" />
            </Link>
            {onMinimize && (
              <button type="button" onClick={onMinimize} title={L.minimize} aria-label={L.minimize} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                <Minus className="size-[18px]" />
              </button>
            )}
            {onClose && (
              <button type="button" onClick={onClose} title={L.close} aria-label={L.close} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="size-[18px]" />
              </button>
            )}
          </>
        )}
      </div>

      {/* The conversation */}
      <div ref={log} role="log" aria-live="polite" aria-label={L.name} className="nd-scroll-thin flex-1 overflow-y-auto px-3 py-4 sm:px-5">
        <ul className="flex flex-col gap-3">
          <AgentBubble name={L.name} text={intro} />
          {msgs.map((m) =>
            m.from === "user" ? (
              <li key={m.id} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-lg bg-primary px-4 py-2.5 text-[15px] text-primary-foreground">{m.text}</p>
              </li>
            ) : (
              <AgentBubble key={m.id} name={L.name} text={m.failed ?? m.text} failed={!!m.failed} onRetry={m.failed ? () => void send(lastQuestion, msgs.filter((x) => x.id !== m.id && !(x.from === "user" && x.text === lastQuestion && x.id === m.id - 1))) : undefined} retry={L.retry}>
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
                {m.login && !user && (
                  <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/help/ask`)}`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                    <LogIn className="size-4" /> {L.login}
                  </Link>
                )}
                {m.handoff && m.id === last?.id && <Handoff locale={locale} labels={L} question={lastQuestion} transcript={history(msgs)} signedIn={!!user} />}
              </AgentBubble>
            ),
          )}
          {busy && (
            <li className="flex items-end gap-2" aria-label={L.typing}>
              <Avatar name={L.name} small />
              <span className="flex items-center gap-1 rounded-3xl rounded-bl-lg bg-muted px-4 py-3.5">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-2 animate-bounce rounded-full bg-muted-foreground/60 motion-reduce:animate-none" style={{ animationDelay: `${i * 140}ms` }} />
                ))}
              </span>
            </li>
          )}
        </ul>
      </div>

      {/* Next questions */}
      {!busy && last?.from === "agent" && !last.failed && (last.suggestions?.length ?? 0) > 0 && (
        <div className="flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:px-5">
          {last.suggestions!.map((s) => (
            <button key={s} type="button" onClick={() => void send(s)} className="shrink-0 rounded-full border border-border bg-background px-3.5 py-1.5 text-sm font-medium transition hover:bg-muted">
              {s}
            </button>
          ))}
        </div>
      )}
      {msgs.length === 0 && !busy && (
        <div className="flex flex-wrap gap-2 px-3 pb-2 sm:px-5">
          {(locale === "bn" ? ["আমার রেজাল্ট", "পড়ার টিপস দাও", "পাসওয়ার্ড ভুলে গেছি", "প্রো প্ল্যানের দাম কত?", "একটা জোকস বলো", "একটা ধাঁধা দাও"] : ["My results", "Study tips", "I forgot my password", "How much is Pro?", "Tell me a joke", "Give me a riddle"]).map((s) => (
            <button key={s} type="button" onClick={() => void send(s)} className="rounded-full border border-border bg-background px-3.5 py-1.5 text-sm font-medium transition hover:bg-muted">
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        className="border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5"
        onSubmit={(e) => {
          e.preventDefault();
          void send(text);
        }}
      >
        <div className="flex items-end gap-2 rounded-3xl border border-border bg-background p-1.5 pl-4 focus-within:ring-2 focus-within:ring-ring">
          <textarea
            ref={box}
            value={text}
            rows={1}
            maxLength={600}
            onChange={(e) => {
              setText(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(text);
              }
            }}
            placeholder={L.ph}
            aria-label={L.ph}
            className="max-h-36 min-h-10 flex-1 resize-none bg-transparent py-2 text-[15px] outline-none"
          />
          <button type="submit" disabled={busy || !text.trim()} aria-label={L.send} className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition disabled:opacity-40">
            {busy ? <Loader2 className="size-[18px] animate-spin" /> : <ArrowUp className="size-5" />}
          </button>
        </div>
        <p className="mt-1.5 px-2 text-[11px] text-muted-foreground">{L.note}</p>
      </form>
    </div>
  );
}

function AgentBubble({ name, text, failed, onRetry, retry, children }: { name: string; text: string; failed?: boolean; onRetry?: () => void; retry?: string; children?: React.ReactNode }) {
  return (
    <li className="flex items-end gap-2">
      <Avatar name={name} small />
      <div className="min-w-0 max-w-[88%]">
        <div className={cn("rounded-3xl rounded-bl-lg px-4 py-2.5 text-[15px] leading-relaxed", failed ? "bg-danger-soft text-danger" : "bg-muted")}>
          <div className="chat-md break-words">
            <ReactMarkdown
              components={{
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
                p: ({ children: c }) => <p className="my-1 first:mt-0 last:mb-0">{c}</p>,
              }}
            >
              {text}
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
