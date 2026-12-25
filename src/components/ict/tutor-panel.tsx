"use client";

import { useIctMe } from "@/components/ict/me";
import { ProWall } from "@/components/ict/pro-gate";
import type { Locale } from "@/lib/i18n/config";

import { GraduationCap, Loader2, Paperclip, Send, X } from "@/components/icons";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { VoiceButton } from "@/components/ui/voice-button";
import type { IctLabels } from "@/lib/i18n/ict";
import type { TutorMode } from "@/lib/ict/tutor-rules";
import { cn } from "@/lib/utils";

type Ask = { mode?: TutorMode; question?: string; code?: string; lang?: string; output?: string; lesson?: string };
const EVENT = "nd:ict-tutor";

/** Opens the tutor from anywhere in the course (a lesson, a runner, a lab). */
export function askTutor(a: Ask) {
  window.dispatchEvent(new CustomEvent<Ask>(EVENT, { detail: a }));
}

const MODES: TutorMode[] = ["explain", "mistake", "hint", "code", "example", "steps", "test"];

/** A button that opens the tutor (no floating bubble — the site's chat bubble already sits there). */
export function TutorButton({ label, lesson, className }: { label: string; lesson?: string; className?: string }) {
  return (
    <button type="button" onClick={() => askTutor({ lesson })} className={cn("inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition active:scale-95", className)}>
      <GraduationCap className="size-4" /> {label}
    </button>
  );
}

/** The HSC ICT tutor: a side panel on computers, a full sheet on phones. Mounted once by the course layout. */
export function TutorPanel({ locale, L, lesson: pageLesson }: { locale: string; L: IctLabels; lesson?: string }) {
  const T = L.tutorPanel;
  const { user } = useAccount();
  const { toolLocked } = useIctMe();
  const locked = toolLocked("tutor");
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<TutorMode>("explain");
  const [q, setQ] = useState("");
  const [ctx, setCtx] = useState<Ask | null>(null);
  const [picked, setLesson] = useState<string | undefined>(undefined);
  const lesson = picked ?? pageLesson;
  const [turns, setTurns] = useState<{ who: "me" | "ai"; text: string; err?: boolean }[]>([]);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const a = (e as CustomEvent<Ask>).detail ?? {};
      setOpen(true);
      if (a.mode) setMode(a.mode);
      if (a.lesson) setLesson(a.lesson);
      setCtx(a.code ? a : null);
      if (a.question) setQ(a.question);
      else if (a.code) setQ("");
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, busy]);

  const send = async () => {
    const question = q.trim();
    if (busy || (!question && !ctx?.code)) return;
    setTurns((t) => [...t, { who: "me", text: `**${T.modes[mode]}**${question ? ` — ${question}` : ""}${ctx?.code ? `\n\n_${T.withCode}_` : ""}` }]);
    setQ("");
    setBusy(true);
    const res = await fetch("/api/ict/tutor", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, question, lesson, code: ctx?.code, lang: ctx?.lang, output: ctx?.output }),
    }).catch(() => null);
    const j = (await res?.json().catch(() => null)) as { ok?: boolean; answer?: string; error?: keyof typeof T.errors; remaining?: number | null } | null;
    setBusy(false);
    if (j?.ok && j.answer) {
      setTurns((t) => [...t, { who: "ai", text: j.answer! }]);
      setLeft(j.remaining ?? null);
    } else setTurns((t) => [...t, { who: "ai", err: true, text: T.errors[j?.error && j.error in T.errors ? j.error : "unavailable"] }]);
  };

  return (
    <>
      <Overlay open={open} onClose={() => setOpen(false)} side="right" title={T.title} closeLabel="×" bodyClassName="flex flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="nd-scroll-thin flex gap-1.5 overflow-x-auto px-4 pb-3 pt-1">
            {MODES.map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition", m === mode ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
                {T.modes[m]}
              </button>
            ))}
          </div>
          <div ref={scroller} className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-4">
            {locked ? (
              <ProWall locale={locale as Locale} signedIn={!!user} compact />
            ) : !user ? (
              <div className="rounded-2xl bg-muted/60 p-4 text-sm">
                {T.login}{" "}
                <Link href={`/${locale}/login?next=${encodeURIComponent(typeof location === "undefined" ? `/${locale}/ict` : location.pathname)}`} className="font-semibold underline">
                  {L.login}
                </Link>
              </div>
            ) : turns.length === 0 ? (
              <p className="rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">{L.tutorText}</p>
            ) : (
              <ul className="flex flex-col gap-3 pb-3">
                {turns.map((t, i) => (
                  <li key={i} className={cn("max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm", t.who === "me" ? "ml-auto bg-primary text-primary-foreground" : t.err ? "bg-danger-soft" : "bg-muted/70")}>
                    <div className="prose-nd prose-sm max-w-none [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-[#0f1115] [&_pre]:p-3 [&_pre]:text-[#e6e6e6]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{t.text}</ReactMarkdown>
                    </div>
                  </li>
                ))}
                {busy && (
                  <li className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> {T.thinking}
                  </li>
                )}
                              </ul>
            )}
          </div>
          {user && !locked && (
            <div className="border-t border-border p-3">
              {ctx?.code && (
                <p className="mb-2 flex items-center gap-1.5 rounded-xl bg-muted px-2.5 py-1.5 text-xs">
                  <Paperclip className="size-3.5" /> <span className="flex-1">{T.withCode}</span>
                  <button type="button" onClick={() => setCtx(null)} aria-label="×" className="rounded-full p-0.5 hover:bg-background">
                    <X className="size-3.5" />
                  </button>
                </p>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  rows={2}
                  maxLength={600}
                  placeholder={T.ph}
                  className="min-h-11 flex-1 resize-none rounded-2xl border border-border bg-card px-3 py-2 text-sm outline-none focus:border-foreground/30"
                />
                <VoiceButton onText={(t) => setQ((x) => (x ? `${x} ${t}` : t))} />
                <button type="button" onClick={send} disabled={busy} aria-label={T.send} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40">
                  <Send className="size-4" />
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
                {T.disclaimer}
                {left !== null && ` · ${T.remaining.replace("{n}", String(left))}`}
              </p>
            </div>
          )}
        </div>
      </Overlay>
    </>
  );
}
