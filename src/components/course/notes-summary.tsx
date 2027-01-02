"use client";

import { Check, Copy, RefreshCw, Sparkles } from "@/components/icons";
import { useState } from "react";
import ReactMarkdown from "react-markdown";

import { CreditLine, type ToolCredits } from "@/components/credits/credit-line";
import { Overlay } from "@/components/ui/sheet";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { OwnMark } from "@/components/credits/own-line";
import { ownHeaders, sawOwn, useOwn } from "@/lib/browser/own-ai";
import { ownSay } from "@/lib/i18n/own-ai";

type L = Dict["dash"]["notes"]["ai"];
export type SavedSummary = { summary: string; cards: { q: string; a: string }[]; createdAt: string };
type Result = ({ ok: true; own?: boolean; cached: boolean; remaining: number | null } & SavedSummary) | { ok: false; error: keyof L["errors"] };

/** "AI summary" for one course's notes: shows the saved summary, or makes one (lib/notes/summary). */
export function NotesSummaryButton({
  courseId,
  courseTitle,
  saved: initialSaved,
  credits,
  L,
  locale,
}: {
  courseId: string;
  courseTitle: string;
  saved: SavedSummary | null;
  credits: ToolCredits | null;
  L: L;
  locale: Locale;
}) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(initialSaved);
  const [remaining, setRemaining] = useState(credits?.left ?? null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const own = useOwn("summary", open && !!credits);

  async function make() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/notes/summary", { method: "POST", headers: { "content-type": "application/json", ...ownHeaders(credits?.cost) }, body: JSON.stringify({ courseId, lang: locale }) });
      const r = (await res.json().catch(() => ({ ok: false, error: res.status === 429 ? "slow" : "unavailable" }))) as Result | { error: string };
      if ("ok" in r && r.ok) {
        sawOwn("summary", r.own);
        setSaved({ summary: r.summary, cards: r.cards, createdAt: r.createdAt });
        setRemaining(r.remaining);
        if (r.cached) setMsg(L.same);
      } else {
        const code = ("error" in r && r.error in L.errors ? r.error : res.status === 429 ? "slow" : "unavailable") as keyof L["errors"];
        if (code === "quota") setRemaining(0);
        setMsg(ownSay(locale, "error" in r ? r.error : null) ?? L.errors[code]);
      }
    } catch {
      setMsg(L.errors.unavailable);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!saved) return;
    const text = `${courseTitle}\n\n${saved.summary}${saved.cards.length ? `\n\n${L.cards}\n${saved.cards.map((c, i) => `${i + 1}. ${c.q}\n   ${c.a}`).join("\n")}` : ""}`;
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  const btn = "inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold disabled:opacity-60";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-semibold transition hover:bg-muted print:hidden"
      >
        <Sparkles className="size-4 text-accent" /> {L.button}
      </button>
      <Overlay open={open} onClose={() => setOpen(false)} side="center" title={`${L.title} — ${courseTitle}`} className="sm:max-w-xl" bodyClassName="p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          {!saved && !busy && <p className="text-sm text-muted-foreground">{L.intro}</p>}
          {busy && <p className="animate-pulse rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">{L.working}</p>}
          {msg && <p className="rounded-2xl bg-muted px-4 py-3 text-sm">{msg}</p>}
          {saved && !busy && (
            <>
              <div className="break-words text-[0.95rem] leading-relaxed [&_h3]:mt-3 [&_h3]:font-bold [&_li]:ml-5 [&_ol]:list-decimal [&_p+p]:mt-2 [&_strong]:font-semibold [&_ul]:list-disc">
                <ReactMarkdown components={{ a: ({ children }) => <span>{children}</span>, img: () => null }}>{saved.summary}</ReactMarkdown>
              </div>
              {saved.cards.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold">{L.cards}</h3>
                  <ol className="mt-2 flex flex-col gap-2">
                    {saved.cards.map((c, i) => (
                      <li key={i} className="rounded-2xl bg-muted/60 px-4 py-3 text-sm">
                        <details>
                          <summary className="cursor-pointer font-semibold">
                            {formatNumber(i + 1, locale)}. {c.q} <span className="ml-1 text-xs font-normal text-muted-foreground">({L.show})</span>
                          </summary>
                          <p className="mt-2 text-muted-foreground">{c.a}</p>
                        </details>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <OwnMark of="summary" lang={locale} />
              <p className="text-xs text-muted-foreground">
                {L.made}: {formatDate(saved.createdAt, locale)} · {L.note}
              </p>
            </>
          )}
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <button type="button" onClick={() => void make()} disabled={busy || (!!credits && remaining !== null && remaining < credits.cost && !saved && !own.goes(true))} className={`${btn} bg-foreground text-background`}>
              {saved ? <RefreshCw className="size-4" /> : <Sparkles className="size-4" />} {saved ? L.refresh : L.make}
            </button>
            {saved && (
              <button type="button" onClick={() => void copy()} className={`${btn} border border-border hover:bg-muted`}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? L.copied : L.copy}
              </button>
            )}
          </div>
          {credits && remaining !== null && <CreditLine cost={credits.cost} left={remaining} renewsAt={credits.renewsAt} lang={locale} tool="summary" />}
        </div>
      </Overlay>
    </>
  );
}
