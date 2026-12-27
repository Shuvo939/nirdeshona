"use client";

import { useState, type FormEvent } from "react";

import { deleteItemAction, plannerChoicesAction, saveSessionAction, saveTaskAction, type PlannerResult } from "@/app/actions/study-planner";
import { toast } from "@/components/community/toast";
import { Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { duration, plannerText } from "@/lib/i18n/planner";
import { ACTIVITIES, type Activity, type PlanItem } from "@/lib/study/plan-items";
import type { PlannerChoices } from "@/lib/study/planner";
import { hm, parseHm, WEEK_ORDER } from "@/lib/study/planner-rules";

import { field, Label, LENGTHS, main, Pick, quiet, weekdayOf } from "./parts";

export type Draft = { item: PlanItem | null; day: string };

/** Add or change a session of the weekly routine, or a task of one day. */
export function TaskSheet({ lang, draft, choices, onChoices, onClose, onSaved, onMove }: { lang: Locale; draft: Draft; choices: PlannerChoices | null; onChoices: (c: PlannerChoices) => void; onClose: () => void; onSaved: () => void; onMove: (i: PlanItem) => void }) {
  const T = plannerText(lang);
  const it = draft.item;
  const [weekly, setWeekly] = useState(it ? it.kind === "session" : true);
  const [activity, setActivity] = useState<Activity>(it?.activity ?? "read");
  const [subjectId, setSubject] = useState(it?.subjectId ?? "");
  const [chapterId, setChapter] = useState(it?.chapterId ?? "");
  const [courseId, setCourse] = useState(it?.courseId ?? "");
  const [title, setTitle] = useState(it?.title ?? "");
  const [timed, setTimed] = useState(it ? it.startMin !== null : true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, dialog] = useConfirm(lang);
  const asked = choices !== null;

  function load() {
    if (!asked) void plannerChoicesAction(lang).then((c) => c && onChoices(c)).catch(() => {});
  }
  const subject = choices?.subjects.find((s) => s.id === subjectId);
  const failed = (r: PlannerResult) => setError(T.errors[r.error ?? ""] ?? T.errors.failed);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const chapter = subject?.chapters.find((c) => c.id === chapterId);
    const course = choices?.courses.find((c) => c.id === courseId);
    const named = title.trim() || (activity === "lesson" ? course?.title : chapter ? `${subject!.name}: ${chapter.name}` : subject?.name) || (activity === "read" ? "" : T.activity[activity]);
    const startMin = weekly || timed ? parseHm(String(f.get("time") ?? "")) : null;
    if (!named || ((weekly || timed) && startMin === null)) return setError(T.errors.invalid);
    const linked = activity === "read" || activity === "practice";
    const what = { activity, subjectId: linked ? subjectId || null : null, chapterId: linked ? chapterId || null : null, courseId: activity === "lesson" ? courseId || null : null, note: String(f.get("note") ?? "") || null, minutes: Number(f.get("minutes")) };
    setBusy(true);
    setError(null);
    const own = it && (it.kind === "session") === weekly ? it.id : null;
    const r = await (weekly
      ? saveSessionAction(own, { ...what, weekday: Number(f.get("weekday")), startMin: startMin!, subject: named.slice(0, 60) })
      : saveTaskAction(own, { ...what, day: String(f.get("day") ?? ""), startMin, title: named.slice(0, 200) })
    ).catch((): PlannerResult => ({ error: "failed" }));
    // Weekly made once, or the other way: the old one goes when the new one is there.
    if (r.ok && it && !own && it.kind !== "past") await deleteItemAction({ kind: it.kind, id: it.id }).catch(() => {});
    setBusy(false);
    if (r.error) return failed(r);
    onSaved();
    onClose();
  }

  async function remove() {
    if (!it || it.kind === "past") return;
    if (!(await confirm({ title: T.removeTitle, text: it.kind === "session" ? T.removeWeekly : T.removeOnce, confirmLabel: T.remove }))) return;
    setBusy(true);
    const r = await deleteItemAction({ kind: it.kind, id: it.id }).catch((): PlannerResult => ({ error: "failed" }));
    setBusy(false);
    if (r.error) return failed(r);
    toast(T.removed);
    onSaved();
    onClose();
  }

  return (
    <Overlay open onClose={onClose} side="bottom" title={it ? T.form.editTitle : T.form.newTitle} closeLabel={T.close} z={70}>
      <form onSubmit={save} className="flex flex-col gap-4 p-4 sm:p-5" onFocus={load} data-task-form>
        <Pick label={T.form.kind} value={weekly ? "weekly" : "once"} onChange={(v) => setWeekly(v === "weekly")} options={[{ v: "weekly", text: T.form.weekly }, { v: "once", text: T.form.once }]} />
        <Label text={T.form.what}>
          <select value={activity} onChange={(e) => (setActivity(e.target.value as Activity), load())} className={field} name="activity">
            {ACTIVITIES.map((a) => (
              <option key={a} value={a}>
                {T.activity[a]}
              </option>
            ))}
          </select>
        </Label>
        {(activity === "read" || activity === "practice") && !!choices?.subjects.length && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Label text={T.form.subject}>
              <select value={subjectId} onChange={(e) => (setSubject(e.target.value), setChapter(""))} className={field} name="subjectId">
                <option value="">{T.form.ownSubject}</option>
                {choices.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Label>
            {subject && (
              <Label text={T.form.chapter}>
                <select value={chapterId} onChange={(e) => setChapter(e.target.value)} className={field} name="chapterId">
                  <option value="">{T.form.wholeSubject}</option>
                  {subject.chapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Label>
            )}
          </div>
        )}
        {activity === "lesson" && !!choices?.courses.length && (
          <Label text={T.form.course}>
            <select value={courseId} onChange={(e) => setCourse(e.target.value)} className={field} name="courseId">
              <option value="">{T.form.anyCourse}</option>
              {choices.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </Label>
        )}
        {activity !== "read" && <p className="-mt-2 text-sm text-muted-foreground">{T.form.linkHint}</p>}
        <Label text={T.form.title}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={weekly ? 60 : 200} placeholder={subject?.name ?? T.form.titlePh} className={field} name="title" />
        </Label>
        <div className="grid grid-cols-2 gap-4">
          {weekly ? (
            <Label text={T.form.day}>
              <select name="weekday" defaultValue={weekdayOf(it?.day ?? draft.day)} className={field}>
                {WEEK_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {T.days[d]}
                  </option>
                ))}
              </select>
            </Label>
          ) : (
            <Label text={T.form.date}>
              <input type="date" name="day" required defaultValue={it?.day ?? draft.day} className={field} />
            </Label>
          )}
          <Label text={T.form.length}>
            <select name="minutes" defaultValue={it?.minutes ?? 45} className={field}>
              {[...new Set([...LENGTHS, ...(it ? [it.minutes] : [])])].sort((a, b) => a - b).map((m) => (
                <option key={m} value={m}>
                  {duration(m, lang)}
                </option>
              ))}
            </select>
          </Label>
          {(weekly || timed) && (
            <Label text={T.form.time}>
              <input type="time" name="time" required defaultValue={it?.startMin != null ? hm(it.startMin) : "18:00"} className={field} />
            </Label>
          )}
          {!weekly && (
            <label className="flex min-h-12 items-center gap-2.5 self-end text-sm font-medium">
              <input type="checkbox" checked={!timed} onChange={(e) => setTimed(!e.target.checked)} className="size-5 accent-[var(--foreground)]" /> {T.form.noTime}
            </label>
          )}
        </div>
        <Label text={T.form.note}>
          <input name="note" defaultValue={it?.note ?? ""} maxLength={200} className={field} />
        </Label>
        {error && (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-wrap gap-2 border-t border-border bg-card p-4 sm:-mx-5 sm:-mb-5">
          <button type="submit" disabled={busy} className={`${main} flex-1`}>
            {T.save}
          </button>
          {it && (
            <>
              <button type="button" disabled={busy} onClick={() => onMove(it)} className={quiet}>
                {T.move}
              </button>
              <button type="button" disabled={busy} onClick={() => void remove()} aria-label={T.remove} className={`${quiet} px-3 text-danger`}>
                <Trash2 className="size-5" />
              </button>
            </>
          )}
        </div>
      </form>
      {dialog}
    </Overlay>
  );
}
