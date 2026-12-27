"use client";

import { useState, type FormEvent } from "react";

import { remindAction, restoreRoutineAction, savePlanAction } from "@/app/actions/study-planner";
import { toast } from "@/components/community/toast";
import { BellRing, CalendarClock, CalendarPlus, History, Pencil, Target } from "@/components/icons";
import { enablePush } from "@/components/messages/push-prompt";
import { PdfButton, PdfShell } from "@/components/pdf/pdf";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { duration, plannerText } from "@/lib/i18n/planner";
import type { Session } from "@/lib/study/plan-items";
import type { OldRoutine } from "@/lib/study/planner";
import { WEEK_ORDER } from "@/lib/study/planner-rules";

import { at, card, dayLabel, digits, field, Label, main, Pick, quiet } from "./parts";

/* The cards beside the plan: goal, reminder, coming exams, files, earlier routines. */

export function GoalCard({ lang, title, date, left, onSaved, off }: { lang: Locale; title: string | null; date: string | null; left: number | null; onSaved: () => void; off?: () => void }) {
  const T = plannerText(lang);
  const G = T.goal;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const r = await savePlanAction({ title: String(f.get("title") ?? ""), targetDate: String(f.get("date") ?? "") }).catch(() => ({ error: "failed" as string | undefined }));
    setBusy(false);
    if (r.error) return setError(T.errors[r.error] ?? T.errors.failed);
    toast(G.saved);
    setOpen(false);
    onSaved();
  }
  return (
    <section className={card} data-goal>
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl tint-rose">
          <Target className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold leading-snug">{left === null ? G.set : left > 0 ? G.left.replace("{n}", digits(left, lang)) : left === 0 ? G.leftToday : G.passed}</p>
          <p className="mt-0.5 break-words text-sm text-muted-foreground">{date ? [title, dayLabel(date, lang, { day: "numeric", month: "long", year: "numeric" })].filter(Boolean).join(", ") : G.setText}</p>
        </div>
        <button type="button" onClick={() => (off ? off() : setOpen(true))} aria-label={`${T.edit}: ${G.title}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-muted hover:bg-border/70">
          <Pencil className="size-4" />
        </button>
      </div>
      <Overlay open={open} onClose={() => setOpen(false)} side="bottom" title={G.title} closeLabel={T.close} z={70}>
        <form onSubmit={save} className="flex flex-col gap-4 p-4 sm:p-5">
          <Label text={G.name}>
            <input name="title" defaultValue={title ?? ""} maxLength={80} placeholder={G.namePh} className={field} />
          </Label>
          <Label text={G.date}>
            <input type="date" name="date" defaultValue={date ?? ""} className={field} />
          </Label>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className={main}>
            {T.save}
          </button>
        </form>
      </Overlay>
    </section>
  );
}

export function RemindCard({ lang, value }: { lang: Locale; value: number | null }) {
  const T = plannerText(lang);
  const R = T.remind;
  const [v, setV] = useState(value);
  const [error, setError] = useState<string | null>(null);
  async function set(next: number | null) {
    const before = v;
    setError(null);
    setV(next);
    if (next !== null) {
      // The browser asks only here, after their own choice.
      const ok = "Notification" in window && (await Notification.requestPermission().catch(() => "denied")) === "granted" && (await enablePush().catch(() => false));
      if (!ok) {
        setV(before);
        return setError(R.blocked);
      }
    }
    const r = await remindAction(next).catch(() => ({ error: "failed" as string | undefined }));
    if (r.error) {
      setV(before);
      return setError(T.errors[r.error] ?? T.errors.failed);
    }
    if (next !== null) toast(R.on);
  }
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <BellRing className="size-5" /> {R.title}
      </h2>
      <p className="mb-3 mt-1 text-sm text-muted-foreground">{R.text}</p>
      <Pick
        label={R.title}
        value={v === null ? "off" : String(v)}
        onChange={(x) => void set(x === "off" ? null : Number(x))}
        options={[{ v: "off", text: R.off }, { v: "0", text: R.at }, { v: "10", text: R.before.replace("{n}", digits(10, lang)) }, { v: "30", text: R.before.replace("{n}", digits(30, lang)) }]}
      />
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}

export type ExamRow = { id: string; href: string; title: string; when: string; kind: "slot" | "registered" | "open" };
export function ExamsCard({ lang, exams }: { lang: Locale; exams: ExamRow[] }) {
  const T = plannerText(lang).exams;
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <CalendarClock className="size-5" /> {T.title}
      </h2>
      {exams.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">{T.none}</p>
      ) : (
        <ul className="mt-2 flex flex-col divide-y divide-border">
          {exams.map((e) => (
            <li key={e.id}>
              <Link href={e.href} className="block py-3 hover:opacity-80">
                <span className="block break-words text-sm font-semibold">{e.title}</span>
                <span className="block text-sm text-muted-foreground">
                  {e.when}, {T.kinds[e.kind]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The week as a table to print or save. */
function WeekSheet({ lang, sessions }: { lang: Locale; sessions: Session[] }) {
  const T = plannerText(lang);
  return (
    <table className="pdf-table">
      <tbody>
        {WEEK_ORDER.map((wd) => {
          const list = sessions.filter((s) => s.weekday === wd);
          return (
            <tr key={wd}>
              <th scope="row" style={{ width: "18%", textAlign: "left", verticalAlign: "top", padding: "8px", borderBottom: "1px solid #ddd" }}>
                {T.days[wd]}
              </th>
              <td style={{ padding: "8px", borderBottom: "1px solid #ddd" }}>
                {list.length === 0
                  ? ""
                  : list.map((s) => (
                      <div key={s.id} style={{ marginBottom: 4 }}>
                        {at(s.startMin, lang)} – {at(s.startMin + s.minutes, lang)}&nbsp;&nbsp;<b>{s.subject}</b>
                        {s.note ? ` (${s.note})` : ""}
                      </div>
                    ))}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function FilesCard({ lang, sessions, old, onSaved }: { lang: Locale; sessions: Session[]; old: OldRoutine[]; onSaved: () => void }) {
  const T = plannerText(lang);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function use(when: string) {
    setBusy(true);
    setError(null);
    const r = await restoreRoutineAction(when).catch(() => ({ error: "failed" as string | undefined }));
    setBusy(false);
    if (r.error) return setError(T.errors[r.error] ?? T.errors.failed);
    toast(T.old.used);
    setOpen(false);
    onSaved();
  }
  return (
    <section className={card}>
      <h2 className="text-base font-semibold">{T.tools.title}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`/api/study/calendar?lang=${lang}`} download className={quiet}>
          <CalendarPlus className="size-4" /> {T.tools.calendar}
        </a>
        {sessions.length > 0 && (
          <PdfButton filename={T.tools.printTitle} label={T.tools.print} className={quiet}>
            <PdfShell kind={T.tools.printTitle} footer="nirdeshona.com">
              <WeekSheet lang={lang} sessions={sessions} />
            </PdfShell>
          </PdfButton>
        )}
        {old.length > 0 && (
          <button type="button" onClick={() => setOpen(true)} className={quiet} data-old-routines>
            <History className="size-4" /> {T.old.title}
          </button>
        )}
      </div>
      <Overlay open={open} onClose={() => setOpen(false)} side="bottom" title={T.old.title} closeLabel={T.close} z={70}>
        <div className="p-4 sm:p-5">
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <ul className="flex flex-col divide-y divide-border">
            {old.map((o) => (
              <li key={o.at} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold">{T.old.until.replace("{d}", dayLabel(o.at.slice(0, 10), lang, { day: "numeric", month: "long", year: "numeric" }))}</p>
                  <p className="text-muted-foreground">
                    {T.old.count.replace("{n}", digits(o.sessions.length, lang))}, {duration(o.sessions.reduce((n, s) => n + s.minutes, 0), lang)}
                  </p>
                  <p className="truncate text-muted-foreground">{[...new Set(o.sessions.map((s) => s.subject))].join(", ")}</p>
                </div>
                <button type="button" disabled={busy} onClick={() => void use(o.at)} className={quiet}>
                  {T.old.use}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Overlay>
    </section>
  );
}
