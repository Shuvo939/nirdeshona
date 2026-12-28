"use client";

import { useCallback, useEffect, useState } from "react";

import { sendQuote } from "@/app/actions/quotes";
import { useAccount } from "@/components/account/account-provider";
import { Check, Clock, Loader2, LogIn, Send, X } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { quotePath } from "@/lib/quotes/path";
import { cn, href } from "@/lib/utils";

import type { QuoteLabels } from "./quote-item";

type Sent = { id: string; no: number; text: string; author: string; status: string; note: string | null; category: string | null };
const box = "w-full rounded-2xl bg-muted px-4 py-3 text-[15px] outline-none transition focus:bg-card focus:ring-2 focus:ring-foreground/15";
const card = "rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5";
const EMPTY = { text: "", author: "", source: "", categoryId: "" };

export function SendQuote({ locale, labels: L, topics, authors }: { locale: Locale; labels: QuoteLabels; topics: { id: string; name: string }[]; authors: string[] }) {
  const { user, status } = useAccount();
  const S = L.send;
  const uid = user?.id;
  const [v, setV] = useState(EMPTY);
  const [lang, setLang] = useState<Locale>(locale);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string; path?: string | null } | null>(null);
  const [mine, setMine] = useState<Sent[]>([]);
  const load = useCallback(async () => {
    const r = await fetch("/api/quotes/sent", { cache: "no-store" }).catch(() => null);
    const d = r?.ok ? ((await r.json().catch(() => null)) as { items: Sent[] } | null) : null;
    if (d) setMine(d.items);
  }, []);
  useEffect(() => {
    if (uid) queueMicrotask(() => void load());
  }, [uid, load]);

  if (status === "ready" && !user)
    return (
      <div className={cn(card, "flex flex-col items-center gap-4 p-8 text-center")}>
        <p className="text-muted-foreground">{S.guest}</p>
        <Link href={`${href(locale, "/login")}?next=${encodeURIComponent(href(locale, "/quotes/new"))}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
          <LogIn className="size-4" /> {L.login}
        </Link>
      </div>
    );

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => {
    setV((x) => ({ ...x, [k]: e.target.value }));
    if (bad === k) setBad(null);
  };
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const miss = v.text.trim().length < 5 ? "text" : v.author.trim().length < 2 ? "author" : v.source.trim().length < 3 ? "source" : null;
    setBad(miss);
    setNote(null);
    if (miss || busy) return;
    setBusy(true);
    const r = await sendQuote({ ...v, categoryId: v.categoryId || null, locale: lang }, locale).catch(() => ({ error: "network" }) as { error: string; field?: string; path?: string | null; message?: string });
    setBusy(false);
    if (!("error" in r)) {
      setV(EMPTY);
      setNote({ ok: true, text: S.done });
      return void load();
    }
    if (r.error === "field") return setBad(r.field ?? "text");
    setNote({ ok: false, text: r.message ?? (r.error === "same" ? (r.path ? S.same : S.sameWaiting) : r.error === "waiting" ? S.waiting : S.failed), path: r.path });
  }
  const err = (k: string, text: string) => bad === k && <span className="mt-1 block text-sm text-danger">{text}</span>;
  const label = "mb-1 block text-sm font-semibold";
  const state = (s: string) => (s === "published" ? { Icon: Check, text: S.state.published, tone: "text-success" } : s === "review" ? { Icon: Clock, text: S.state.review, tone: "text-muted-foreground" } : { Icon: X, text: S.state.no, tone: "text-danger" });

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <form onSubmit={submit} className={cn(card, "flex flex-col gap-4")} data-send-quote noValidate>
        <div role="group" aria-label={L.language} className="inline-flex self-start gap-1 rounded-full bg-foreground/[0.05] p-1">
          {(["bn", "en"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={cn("h-9 rounded-full px-4 text-sm font-semibold", lang === l ? "bg-card shadow-soft" : "text-muted-foreground")}>
              {l === "bn" ? "বাংলা" : "English"}
            </button>
          ))}
        </div>
        <label>
          <span className={label}>{S.words}</span>
          <textarea value={v.text} onChange={set("text")} rows={4} maxLength={1500} lang={lang} aria-invalid={bad === "text"} className={cn(box, "font-display text-lg leading-relaxed")} />
          {err("text", S.needText)}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className={label}>{S.who}</span>
            <input value={v.author} onChange={set("author")} maxLength={120} list="nd-quote-authors" aria-invalid={bad === "author"} className={box} />
            <datalist id="nd-quote-authors">
              {authors.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
            {err("author", S.needAuthor)}
          </label>
          <label>
            <span className={label}>{L.topics}</span>
            <select value={v.categoryId} onChange={set("categoryId")} className={box}>
              <option value="">{S.anyTopic}</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          <span className={label}>{S.where}</span>
          <input value={v.source} onChange={set("source")} maxLength={200} placeholder={S.whereHint} aria-invalid={bad === "source"} className={box} />
          {err("source", S.needSource)}
        </label>
        {note && (
          <p role="status" className={cn("rounded-2xl px-4 py-3 text-sm", note.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
            {note.text}{" "}
            {note.path && (
              <Link href={href(locale, note.path)} className="font-semibold underline">
                {L.open}
              </Link>
            )}
          </p>
        )}
        <button type="submit" disabled={busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-foreground px-6 font-semibold text-background disabled:opacity-60">
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />} {S.send}
        </button>
        <p className="text-xs leading-relaxed text-muted-foreground">{S.rules}</p>
      </form>
      {mine.length > 0 && (
        <section className={card} data-sent-quotes>
          <h2 className="font-semibold">{S.mine}</h2>
          <ul className="mt-2 divide-y divide-border">
            {mine.map((m) => {
              const st = state(m.status);
              const body = <span className="line-clamp-2">“{m.text}”</span>;
              return (
                <li key={m.id} className="py-3">
                  {m.status === "published" ? <Link href={href(locale, quotePath(m.category, m.no))} className="hover:underline">{body}</Link> : body}
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    {m.author} ·
                    <span className={cn("inline-flex items-center gap-1 font-semibold", st.tone)}>
                      <st.Icon className="size-3.5" /> {st.text}
                    </span>
                  </span>
                  {m.note && m.status === "archived" && <span className="mt-1 block text-sm">{m.note}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
