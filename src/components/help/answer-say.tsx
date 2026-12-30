"use client";

import { useEffect, useRef, useState } from "react";

import { addMyCards } from "@/app/actions/own-cards";
import { toast } from "@/components/community/toast";
import { Check, Coins, Copy, Ellipsis, Flag, Loader2, Pause, RefreshCw, Repeat, ThumbsDown, ThumbsUp, Volume2, X } from "@/components/icons";
import { useListen } from "@/components/quotes/use-listen";
import { spoken } from "@/lib/help/spoken";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import type { TutorMode } from "@/lib/ict/tutor-rules";
import { REASONS, type Reason, type ReportStatus } from "@/lib/help/report-rules";
import { isLocal, knownNow, rateLocal } from "@/lib/browser/disha-local";
import { Popover } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const post = (body: object) => fetch("/api/help/disha", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);

type Turn = { role: "user" | "agent"; text: string };

export type Way = { label: string; how: TutorMode; say: string };

/**
 * Under one of Disha's answers, one row: copy, hear it, helpful or not, told another way, and the rest behind
 * the three dots (into revision, a report that shows what it sends). Both menus float above the row: under it stands the writing box.
 */
export function AnswerBar({
  locale,
  lang,
  answer,
  question,
  before,
  signedIn,
  ways,
  onWay,
  cost,
  onSaid,
}: {
  locale: Locale;
  /** The language of the answer, for the voice. */
  lang: Locale;
  answer: { ref?: string; receipt?: string; text: string; said?: 1 | -1; reported?: boolean };
  question: string;
  before: Turn[];
  signedIn: boolean;
  /** The same told differently; on the newest answer only. */
  ways?: Way[];
  onWay: (w: Way) => void;
  /** Credits this answer took. */
  cost?: number;
  onSaid: (v: { said?: 1 | -1; reported?: boolean }) => void;
}) {
  const T = dishaText(locale);
  const [open, setOpen] = useState<null | "report" | "ways" | "more">(null);
  const waysBtn = useRef<HTMLButtonElement>(null);
  const moreBtn = useRef<HTMLButtonElement>(null);
  const [thanks, setThanks] = useState(false);
  const [copied, setCopied] = useState(false);
  const [card, setCard] = useState<"idle" | "busy" | "done">("idle");
  const { can, speaking, speak, stop } = useListen(lang);
  const ref = answer.ref;
  const rate = (said: 1 | -1) => {
    if (!ref) return;
    if (answer.said !== said) {
      // One answered on this device is told with the next batch.
      if (isLocal(ref)) rateLocal(ref, { rate: said === 1 });
      else void post({ do: "rate", ref, helpful: said === 1 });
    }
    onSaid({ said });
    setThanks(said === 1);
    setOpen(said === -1 && !answer.reported ? "report" : null);
  };
  const copy = () =>
    void navigator.clipboard
      .writeText(answer.text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => toast(T.after.failed));
  const revise = async () => {
    setCard("busy");
    const n = await addMyCards([{ front: question.slice(0, 1500), back: answer.text.slice(0, 3000) }], "disha").catch(() => 0);
    if (!n) toast(T.after.failed);
    setCard(n ? "done" : "idle");
  };
  const btn = "grid size-10 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";
  const item = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition hover:bg-muted disabled:opacity-60";
  const toggle = (v: "ways" | "more") => setOpen((o) => (o === v ? null : v));
  const close = (v: "ways" | "more") => () => setOpen((o) => (o === v ? null : o));
  const canRevise = signedIn && !!question.trim();
  return (
    <div className="mt-1" onKeyDown={(e) => e.key === "Escape" && open && open !== "report" && (e.stopPropagation(), setOpen(null))}>
      <div className="-ml-2.5 flex flex-wrap items-center">
        <button type="button" onClick={copy} aria-label={copied ? T.after.copied : T.after.copy} title={T.after.copy} className={btn}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
        {can && (
          <button type="button" onClick={() => (speaking ? stop() : speak(spoken(answer.text)))} aria-label={speaking ? T.turn.quiet : T.turn.listen} title={speaking ? T.turn.quiet : T.turn.listen} className={cn(btn, speaking && "text-foreground")}>
            {speaking ? <Pause className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        )}
        {ref && (
          <>
            <button type="button" onClick={() => rate(1)} aria-pressed={answer.said === 1} aria-label={T.helped} title={T.helped} className={cn(btn, answer.said === 1 && "text-success")}>
              <ThumbsUp className="size-4" />
            </button>
            <button type="button" onClick={() => rate(-1)} aria-pressed={answer.said === -1} aria-label={T.unhelpful} title={T.unhelpful} className={cn(btn, answer.said === -1 && "text-danger")}>
              <ThumbsDown className="size-4" />
            </button>
          </>
        )}
        {ways && ways.length > 0 && (
          <button ref={waysBtn} type="button" onClick={() => toggle("ways")} aria-expanded={open === "ways"} aria-haspopup="menu" className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground", open === "ways" && "bg-muted text-foreground")} data-disha-next>
            <RefreshCw className="size-4" /> {T.turn.ways}
          </button>
        )}
        {(ref || canRevise) && (
          <button ref={moreBtn} type="button" onClick={() => toggle("more")} aria-expanded={open === "more"} aria-haspopup="menu" aria-label={T.turn.more} title={T.turn.more} className={cn(btn, open === "more" && "bg-muted text-foreground")}>
            <Ellipsis className="size-4.5" />
          </button>
        )}
        {thanks && <span className="px-1 text-xs text-muted-foreground">{T.thanks}</span>}
        {!!cost && (
          <span title={T.after.each.replace("{n}", formatNumber(cost, locale))} className="ml-auto inline-flex items-center gap-1 pl-2 text-xs tabular-nums text-muted-foreground">
            <Coins aria-hidden className="size-3.5" />
            <span aria-hidden>{formatNumber(cost, locale)}</span>
            <span className="sr-only">{T.after.each.replace("{n}", formatNumber(cost, locale))}</span>
          </span>
        )}
      </div>
      {ways && (
        <Popover above open={open === "ways"} onClose={close("ways")} anchor={waysBtn} width={320} label={T.turn.ways} className="p-1.5">
          <div role="menu" className="grid grid-cols-2 gap-0.5">
          {ways.map((w) => (
            <button key={w.label} type="button" role="menuitem" onClick={() => (setOpen(null), onWay(w))} className={item}>
              {w.label}
            </button>
          ))}
          </div>
        </Popover>
      )}
      <Popover above open={open === "more"} onClose={close("more")} anchor={moreBtn} width={220} label={T.turn.more} className="p-1.5">
        <div role="menu">
          {canRevise && (
            <button type="button" role="menuitem" disabled={card !== "idle"} onClick={() => void revise()} className={item}>
              {card === "done" ? <Check className="size-4 text-success" /> : <Repeat className="size-4" />} {card === "done" ? T.after.revised : T.after.revise}
            </button>
          )}
          {ref && (
            <button type="button" role="menuitem" disabled={answer.reported} onClick={() => setOpen("report")} className={item}>
              <Flag className="size-4" /> {T.report}
            </button>
          )}
        </div>
      </Popover>
      {answer.reported && <p className="text-xs text-muted-foreground">{signedIn ? T.sentMember : T.sent}</p>}
      {open === "report" && ref && !answer.reported && (
        <ReportForm
          locale={locale}
          voted={answer.said === -1}
          before={before}
          onClose={() => setOpen(null)}
          send={async (v) => {
            if (isLocal(ref)) await knownNow();
            const r = await post({ do: "report", ref, receipt: answer.receipt, locale, question: question.slice(0, 2000), answer: answer.text.slice(0, 12_000), path: window.location.pathname.slice(0, 400), ...v });
            if (!r?.ok) return r?.status === 429 && ((await r.json().catch(() => null)) as { error?: string } | null)?.error === "too_many" ? T.tooMany : T.failed;
            setOpen(null);
            onSaid({ reported: true });
            return null;
          }}
        />
      )}
    </div>
  );
}

function ReportForm({ locale, voted, before, onClose, send }: { locale: Locale; voted: boolean; before: Turn[]; onClose: () => void; send: (v: { reason: Reason; comment?: string; expected?: string; before?: Turn[] }) => Promise<string | null> }) {
  const T = dishaText(locale);
  const [reason, setReason] = useState<Reason | null>(null);
  const [comment, setComment] = useState("");
  const [expected, setExpected] = useState("");
  const [withBefore, setWithBefore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The form opens under the last answer: bring all of it into view, again when it grows.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    form.current?.scrollIntoView({ block: "nearest" });
  }, [reason]);
  const area = "w-full resize-none rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";
  return (
    <form
      ref={form}
      className="mt-1 flex flex-col gap-2.5 rounded-2xl border border-border bg-background p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!reason || busy) return;
        setBusy(true);
        const failed = await send({ reason, comment: comment || undefined, expected: expected || undefined, before: withBefore && before.length ? before : undefined });
        // Sent: the form is gone.
        if (failed) {
          setError(failed);
          setBusy(false);
        }
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{T.what}</p>
          {voted && <p className="text-xs text-muted-foreground">{T.optional}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={T.close} className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
          <X className="size-4" />
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={T.what}>
        {REASONS.map((r) => (
          <button key={r} type="button" role="radio" aria-checked={reason === r} onClick={() => setReason(r)} className={cn("rounded-full border px-3 py-1.5 text-sm transition", reason === r ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}>
            {T.reasons[r]}
          </button>
        ))}
      </div>
      {reason && (
        <>
          <textarea rows={2} maxLength={2000} value={expected} onChange={(e) => setExpected(e.target.value)} placeholder={T.expected} aria-label={T.expected} className={area} />
          <textarea rows={1} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={T.comment} aria-label={T.comment} className={area} />
          <p className="text-xs text-muted-foreground">
            <b className="font-semibold text-foreground">{T.sending}:</b> {T.sendingNote}
          </p>
          {before.length > 0 && (
            <div className="text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={withBefore} onChange={(e) => setWithBefore(e.target.checked)} className="size-4 accent-foreground" /> {T.before}
              </label>
              <details className="mt-1 text-xs text-muted-foreground">
                <summary className="cursor-pointer">{T.seeBefore}</summary>
                <ul className="mt-1 flex flex-col gap-1">
                  {before.map((m, i) => (
                    <li key={i} className="line-clamp-2">
                      {m.role === "user" ? `${T.you}: ` : ""}
                      {m.text}
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          )}
          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="inline-flex h-10 items-center gap-1.5 self-end rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {busy && <Loader2 className="size-4 animate-spin" />} {T.send}
          </button>
        </>
      )}
    </form>
  );
}

const ASKED = "nd.disha.asked";
const WEEK = 7 * 86_400_000;

/** After a longer conversation, at most once a week: was it any help? */
export function ChatSay({ locale, reply, questions }: { locale: Locale; reply: string | undefined; questions: number }) {
  const T = dishaText(locale);
  const [show, setShow] = useState(false);
  const due = !!reply && questions >= 4;
  useEffect(() => {
    if (!due) return;
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- when it was last asked is known only in this browser
      if (Date.now() - Number(localStorage.getItem(ASKED) ?? 0) > WEEK) setShow(true);
    } catch {}
  }, [due]);
  if (!show || !due) return null;
  const done = (helpful?: boolean) => {
    try {
      localStorage.setItem(ASKED, String(Date.now()));
    } catch {}
    if (helpful !== undefined && reply && isLocal(reply)) rateLocal(reply, { chat: helpful });
    else if (helpful !== undefined) void post({ do: "chat", ref: reply, helpful });
    setShow(false);
  };
  const btn = "rounded-full bg-muted px-3 py-1 font-semibold transition hover:bg-border";
  return (
    <div className="mb-2 flex items-center gap-2 px-1 text-sm">
      <span className="min-w-0 flex-1 text-muted-foreground">{T.chat}</span>
      <button type="button" onClick={() => done(true)} className={btn}>
        {T.yes}
      </button>
      <button type="button" onClick={() => done(false)} className={btn}>
        {T.no}
      </button>
      <button type="button" onClick={() => done()} aria-label={T.close} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted">
        <X className="size-4" />
      </button>
    </div>
  );
}

type Mine = { id: string; question: string; status: ReportStatus; reply: string | null };

/** The reader's own reports, under their old conversations. */
export function MyReports({ locale, onAsk }: { locale: Locale; onAsk: (q: string) => void }) {
  const T = dishaText(locale);
  const [rows, setRows] = useState<Mine[]>([]);
  useEffect(() => {
    const stop = new AbortController();
    fetch("/api/help/disha", { signal: stop.signal })
      .then((r) => r.json() as Promise<{ reports?: Mine[] }>)
      .then((r) => setRows(r.reports ?? []))
      .catch(() => {});
    return () => stop.abort();
  }, []);
  if (!rows.length) return null;
  return (
    <section className="mt-5">
      <h3 className="font-sans text-sm font-bold">{T.mine}</h3>
      <ul className="mt-1 divide-y divide-border">
        {rows.map((r) => (
          <li key={r.id} className="py-3 text-sm">
            <div className="flex items-start gap-3">
              <span className="line-clamp-2 min-w-0 flex-1">{r.question}</span>
              <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", r.status === "fixed" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>{T.status[r.status]}</span>
            </div>
            {r.reply && <p className="mt-1 text-xs text-muted-foreground">{r.reply}</p>}
            {r.status === "fixed" && (
              <button type="button" onClick={() => onAsk(r.question)} className="mt-1 text-xs font-semibold underline underline-offset-2">
                {T.again}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
