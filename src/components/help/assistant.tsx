"use client";

import { Bot, LifeBuoy, Loader2, SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

type L = Dict["help"]["assistant"];
type Reply = {
  intent: "my_results" | "contact" | "greeting" | null;
  signedIn: boolean;
  results: { title: string; pct: number | null; href: string }[] | null;
  hits: { slug: string; title: string; summary: string | null }[];
};
type Msg = { id: number; from: "me"; text: string } | { id: number; from: "bot"; text?: string; reply?: Reply; ask?: string; failed?: boolean };

/**
 * The help assistant: a small chat that answers from the help centre (no AI). It recognises a
 * greeting, "my results" (signed in only) and asking for a person; when it finds nothing it
 * offers a support ticket with the question already filled in.
 */
export function HelpAssistant({ locale, labels: L }: { locale: Locale; labels: L }) {
  const pct = (n: number) => formatNumber(n, locale);
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, from: "bot", text: L.hello }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const seq = useRef(1);

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const ask = async (q: string) => {
    q = q.trim();
    if (!q || busy) return;
    setText("");
    setMsgs((m) => [...m, { id: seq.current++, from: "me", text: q }]);
    setBusy(true);
    try {
      const res = await fetch("/api/help/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q, locale }) });
      if (!res.ok) throw new Error(String(res.status));
      const reply = (await res.json()) as Reply;
      setMsgs((m) => [...m, { id: seq.current++, from: "bot", reply, ask: q }]);
    } catch {
      setMsgs((m) => [...m, { id: seq.current++, from: "bot", failed: true, ask: q }]);
    } finally {
      setBusy(false);
    }
  };

  const ticket = (q?: string) => (
    <Link
      href={`/${locale}/contact?topic=support${q ? `&message=${encodeURIComponent(q)}` : ""}`}
      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
    >
      <LifeBuoy className="size-3.5" /> {L.ticket}
    </Link>
  );

  const body = (m: Extract<Msg, { from: "bot" }>) => {
    if (m.text) return <p>{m.text}</p>;
    if (m.failed) return <p>{L.error}</p>;
    const r = m.reply!;
    return (
      <div className="flex flex-col gap-2">
        {r.intent === "greeting" && <p>{L.greet}</p>}
        {r.intent === "contact" && (
          <div>
            <p>{L.human}</p>
            {ticket(m.ask)}
          </div>
        )}
        {r.intent === "my_results" &&
          (r.signedIn ? (
            r.results?.length ? (
              <div>
                <p className="mb-1.5">{L.yourResults}</p>
                <ul className="flex flex-col gap-1">
                  {r.results.map((x) => (
                    <li key={x.href}>
                      <Link href={`/${locale}${x.href}`} className="flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-2 text-[13px] font-semibold hover:bg-muted">
                        <span className="truncate">{x.title}</span>
                        {x.pct !== null && <span className="shrink-0 tabular-nums">{pct(x.pct)}%</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p>{L.noResults}</p>
            )
          ) : (
            <p>
              {L.loginForResults}{" "}
              <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/help`)}`} className="font-semibold underline">
                {L.login}
              </Link>
            </p>
          ))}
        {r.hits.length > 0 && (
          <div>
            <p className="mb-1.5">{L.found}</p>
            <ul className="flex flex-col gap-1">
              {r.hits.map((h) => (
                <li key={h.slug}>
                  <Link href={`/${locale}/help/${h.slug}`} className="block rounded-xl bg-card px-3 py-2 hover:bg-muted">
                    <span className="block text-[13px] font-semibold">{h.title}</span>
                    {h.summary && <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{h.summary}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {!r.hits.length && r.intent !== "greeting" && r.intent !== "contact" && !(r.intent === "my_results") && (
          <div>
            <p>{L.none}</p>
            {ticket(m.ask)}
          </div>
        )}
      </div>
    );
  };

  return (
    <section id="assistant" className="flex scroll-mt-24 flex-col overflow-hidden rounded-3xl bg-card shadow-soft">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Bot className="size-5" />
        </span>
        <h2 className="font-semibold">{L.title}</h2>
      </header>
      <div ref={list} className="flex h-80 flex-col gap-3 overflow-y-auto px-4 py-4 text-sm leading-relaxed" aria-live="polite">
        {msgs.map((m) =>
          m.from === "me" ? (
            <div key={m.id} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-primary-foreground">
              <span className="sr-only">{L.you}: </span>
              {m.text}
            </div>
          ) : (
            <div key={m.id} className="max-w-[90%] rounded-2xl rounded-bl-md bg-muted px-3.5 py-2.5">
              {body(m)}
            </div>
          ),
        )}
        {busy && (
          <div className="inline-flex w-fit items-center gap-2 rounded-2xl bg-muted px-3.5 py-2 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
          </div>
        )}
      </div>
      {msgs.length === 1 && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-3">
          {L.suggestions.map((s) => (
            <button key={s} type="button" onClick={() => void ask(s)} className="rounded-full border border-border px-3 py-1 text-xs font-medium transition hover:bg-muted">
              {s}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(text);
        }}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={L.ph}
          maxLength={300}
          aria-label={L.ph}
          className="h-11 min-w-0 flex-1 rounded-full bg-muted px-4 text-sm outline-none focus:ring-2 focus:ring-primary/30"
        />
        <button type="submit" disabled={busy || !text.trim()} aria-label={L.send} className={cn("grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition", (busy || !text.trim()) && "opacity-50")}>
          <SendHorizontal className="size-4" />
        </button>
      </form>
    </section>
  );
}
