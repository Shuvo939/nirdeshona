"use client";

import {
  BookOpenCheck,
  Briefcase,
  CalendarClock,
  Check,
  Clock3,
  Compass,
  GraduationCap,
  Landmark,
  Lightbulb,
  Presentation,
  School,
  Sparkles,
  Target,
  type LucideIcon,
} from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import { saveOnboarding, skipOnboarding } from "@/app/actions/account";
import type { Dict } from "@/lib/i18n/dict";
import { GROUP_LEVELS, subjectForGroup, groupRank } from "@/lib/syllabus/groups";
import { subjectChoices } from "@/lib/syllabus/choices";
import { cn } from "@/lib/utils";

type Type = "general" | "student" | "teacher";
type Group = "science" | "commerce" | "humanities";
type Goal = "board" | "admission" | "job" | "skills" | "explore" | "teach";
type Time = "morning" | "noon" | "evening" | "night";
type Option = { value: string; label: string };
type Step = "who" | "level" | "subjects" | "goal" | "habits" | "interests" | "done";

/** Levels where Bangladeshi students choose a group (class 9 to HSC, and admission units). */
const hasGroups = (level: string | null) => !!level && (GROUP_LEVELS.test(level) || level.startsWith("admission"));

const GOAL_ICON: Record<Goal, LucideIcon> = { board: School, admission: Landmark, job: Briefcase, skills: Lightbulb, explore: Compass, teach: Presentation };
const MINUTES = [15, 30, 45, 60, 90, 120, 180];

function stepsFor(type: Type | null): Step[] {
  if (type === "student") return ["who", "level", "subjects", "goal", "habits", "interests", "done"];
  if (type === "teacher") return ["who", "level", "subjects", "interests", "done"];
  if (type === "general") return ["who", "goal", "habits", "interests", "done"];
  return ["who"];
}

/**
 * First-run questions, one short screen at a time (phones first): who they are, class and group,
 * the subjects to focus on, their goal and exam date, how long and when they study, and interests.
 * The last screen shows what was arranged from the answers. Every answer can be changed later.
 */
export function OnboardingForm({
  locale,
  t,
  next,
  levels,
  subjects,
  interests,
  initial,
  only,
}: {
  locale: string;
  t: Dict["onboarding"];
  next: string;
  levels: Option[];
  /** Subjects per level slug (slug + name). */
  subjects: Record<string, Option[]>;
  interests: Option[];
  /** Opened from a page to change just this: the class (with its subjects) or only the subjects. */
  only?: "class" | "subjects" | null;
  initial: {
    accountType: Type | null;
    levelSlug: string | null;
    groupSlug: Group | null;
    interests: string[];
    subjectSlugs: string[];
    goal: Goal | null;
    targetExamAt: string | null;
    dailyMinutes: number | null;
    studyTime: Time | null;
  };
}) {
  const [step, setStep] = useState<Step>(only === "class" ? "level" : only === "subjects" ? "subjects" : "who");
  const [type, setType] = useState<Type | null>(initial.accountType ?? (only ? "student" : null));
  const [level, setLevel] = useState<string | null>(initial.levelSlug);
  const [group, setGroup] = useState<Group | null>(initial.groupSlug);
  const [subs, setSubs] = useState<string[]>(initial.subjectSlugs);
  const [goal, setGoal] = useState<Goal | null>(initial.goal);
  const [date, setDate] = useState<string>(initial.targetExamAt ?? "");
  const [minutes, setMinutes] = useState<number | null>(initial.dailyMinutes);
  const [time, setTime] = useState<Time | null>(initial.studyTime);
  const [picked, setPicked] = useState<string[]>(initial.interests);
  const [busy, setBusy] = useState(false);

  // This page has its own bottom bar: the site's tab bar steps aside meanwhile.
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.focus = "setup";
    return () => {
      if (d.focus === "setup") delete d.focus;
    };
  }, []);

  const steps: Step[] = only === "class" ? ["level", "subjects"] : only === "subjects" ? ["subjects"] : stepsFor(type);
  const last = !!only && steps.indexOf(step) === steps.length - 1;
  const at = Math.max(0, steps.indexOf(step));
  const nf = (v: number) => v.toLocaleString(locale === "bn" ? "bn-BD" : "en-US");
  const levelName = levels.find((l) => l.value === level)?.label ?? "";

  const levelSubjects = useMemo(() => {
    const list = (level && subjects[level]) || [];
    const g = type === "student" && hasGroups(level) ? group : null;
    return list.filter((x) => subjectForGroup(x.value, g, level)).sort((a, b) => groupRank(a.value, g) - groupRank(b.value, g));
  }, [level, group, subjects, type]);

  // SSC and HSC students choose some of their subjects: asked by name, with the compulsory ones shown as given.
  const choices = type === "student" ? subjectChoices(level, group) : null;
  const chosen = choices ? subs.filter((s) => choices.choose.some((c) => c.slug === s)) : [];

  const [today] = useState(() => new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10));
  const canNext =
    step === "who"
      ? !!type
      : step === "level"
        ? !!level && (type !== "student" || !hasGroups(level) || !!group)
        : step === "subjects"
          ? !choices || chosen.length > 0
        : step === "goal"
          ? !!goal
          : step === "interests"
            ? picked.length > 0
            : true;

  const go = (d: 1 | -1) => {
    const list = steps;
    const i = list.indexOf(step);
    setStep(list[Math.min(list.length - 1, Math.max(0, i + d))]!);
    window.scrollTo({ top: 0 });
  };

  async function finish() {
    if (!type) return;
    setBusy(true);
    const student = type === "student";
    const res = await saveOnboarding({
      accountType: type,
      levelSlug: type === "general" ? null : level,
      groupSlug: student && hasGroups(level) ? group : null,
      interests: picked,
      subjectSlugs: type === "general" ? [] : choices ? chosen : subs.filter((s) => levelSubjects.some((x) => x.value === s)),
      goal: type === "teacher" ? "teach" : goal,
      targetExamAt: student && date ? date : null,
      dailyMinutes: type === "teacher" ? null : minutes,
      studyTime: type === "teacher" ? null : time,
    }).catch(() => null);
    if (res?.ok) window.location.assign(next);
    else setBusy(false);
  }

  const card = (active: boolean) =>
    cn(
      "flex w-full items-center gap-3.5 rounded-3xl bg-card p-3.5 text-left shadow-soft ring-1 transition active:scale-[0.99] sm:p-4",
      active ? "ring-2 ring-foreground" : "ring-transparent hover:ring-border",
    );
  const chip = (active: boolean) =>
    cn(
      "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition active:scale-[0.97]",
      active ? "bg-foreground text-background" : "bg-card shadow-soft hover:bg-muted",
    );
  const title = (text: string, sub?: string) => (
    <div className="mb-1">
      <h2 className="text-[1.35rem] font-bold leading-snug">{text}</h2>
      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
  const dailyLabel = (m: number) => (m >= 60 && m % 60 === 0 ? t.hours.replace("{n}", nf(m / 60)) : t.minutes.replace("{n}", nf(m)));

  return (
    <div className="flex min-h-[calc(100dvh-14rem)] flex-col">
      {/* Progress */}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex flex-1 gap-1">
          {steps.map((s, i) => (
            <span key={s} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= at ? "bg-foreground" : "bg-foreground/10")} />
          ))}
        </div>
        {steps.length > 1 && <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">{t.of.replace("{n}", nf(at + 1)).replace("{total}", nf(steps.length))}</span>}
      </div>

      <div key={step} className="animate-fade-in flex flex-1 flex-col gap-4">
        {step === "who" && (
          <>
            {title(t.whoTitle)}
            {(
              [
                ["student", GraduationCap],
                ["teacher", Presentation],
                ["general", Sparkles],
              ] as const
            ).map(([v, Ico]) => (
              <button key={v} type="button" aria-pressed={type === v} onClick={() => setType(v)} className={card(type === v)}>
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl transition", type === v ? "bg-foreground text-background" : "bg-muted text-foreground")}>
                  <Ico className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t.types[v].label}</span>
                  <span className="block text-sm leading-snug text-muted-foreground">{t.types[v].text}</span>
                </span>
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2 transition", type === v ? "border-foreground bg-foreground text-background" : "border-border")}>
                  {type === v && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </button>
            ))}
            {type === "teacher" && <p className="rounded-2xl bg-muted p-3 text-sm leading-relaxed">{t.teacherNote}</p>}
          </>
        )}

        {step === "level" && (
          <>
            {title(type === "teacher" ? t.teachLevelTitle : t.levelTitle)}
            <div className="flex flex-wrap gap-2">
              {levels.map((l) => (
                <button key={l.value} type="button" aria-pressed={level === l.value} onClick={() => setLevel(l.value)} className={chip(level === l.value)}>
                  {l.label}
                </button>
              ))}
            </div>
            {type === "student" && hasGroups(level) && (
              <div className="mt-3 flex flex-col gap-2">
                <h3 className="font-semibold">{t.groupTitle}</h3>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(t.groups) as Group[]).map((g) => (
                    <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={cn(chip(group === g), "justify-center px-2")}>
                      {t.groups[g]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {step === "subjects" && (
          <>
            {title(type === "teacher" ? t.teachSubjectsTitle : choices ? t.chooseTitle : t.subjectsTitle, type === "teacher" ? undefined : choices ? t.chooseText : t.subjectsText)}
            {choices ? (
              <>
                <h3 className="mt-1 text-sm font-semibold text-muted-foreground">{t.chooseOwn}</h3>
                <div className="flex flex-wrap gap-2">
                  {choices.choose.map((o) => {
                    const on = chosen.includes(o.slug);
                    return (
                      <button key={o.slug} type="button" aria-pressed={on} onClick={() => setSubs((p) => (on ? p.filter((x) => x !== o.slug) : [...p, o.slug]))} className={chip(on)}>
                        {on && <Check className="size-4" />} {locale === "bn" ? o.bn : o.en}
                      </button>
                    );
                  })}
                </div>
                <h3 className="mt-3 text-sm font-semibold text-muted-foreground">{t.everyone}</h3>
                <ul className="flex flex-wrap gap-2">
                  {choices.all.map((o) => (
                    <li key={o.slug} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm font-medium text-muted-foreground">
                      <Check className="size-3.5" /> {locale === "bn" ? o.bn : o.en}
                    </li>
                  ))}
                </ul>
              </>
            ) : levelSubjects.length === 0 ? (
              <p className="rounded-2xl bg-muted p-4 text-sm">{t.noSubjects}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={subs.length === 0} onClick={() => setSubs([])} className={chip(subs.length === 0)}>
                  {t.allSubjects}
                </button>
                {levelSubjects.map((o) => {
                  const on = subs.includes(o.value);
                  return (
                    <button key={o.value} type="button" aria-pressed={on} onClick={() => setSubs((p) => (on ? p.filter((x) => x !== o.value) : [...p, o.value]))} className={chip(on)}>
                      {on && <Check className="size-4" />} {o.label}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {step === "goal" && (
          <>
            {title(t.goalTitle)}
            <div className="grid gap-2 sm:grid-cols-2">
              {(type === "student" ? (["board", "admission", "job", "skills"] as const) : (["skills", "job", "explore"] as const)).map((g) => {
                const Ico = GOAL_ICON[g];
                return (
                  <button key={g} type="button" aria-pressed={goal === g} onClick={() => setGoal(g)} className={card(goal === g)}>
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", goal === g ? "bg-foreground text-background" : "bg-muted")}>
                      <Ico className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t.goals[g].label}</span>
                      <span className="block text-[13px] leading-snug text-muted-foreground">{t.goals[g].text}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {type === "student" && (
              <label className="mt-2 flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
                <span className="flex items-center gap-2 font-semibold">
                  <CalendarClock className="size-5" /> {t.examDateTitle}
                </span>
                <span className="text-sm text-muted-foreground">{t.examDateText}</span>
                <span className="flex items-center gap-2">
                  <input
                    type="date"
                    min={today}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="h-12 min-w-0 flex-1 rounded-2xl border border-border bg-background px-3 text-base"
                  />
                  {date && (
                    <button type="button" onClick={() => setDate("")} className="h-12 shrink-0 rounded-2xl px-3 text-sm font-semibold text-muted-foreground hover:bg-muted">
                      {t.examDateClear}
                    </button>
                  )}
                </span>
              </label>
            )}
          </>
        )}

        {step === "habits" && (
          <>
            {title(t.habitsTitle)}
            <div className="grid grid-cols-4 gap-2">
              {MINUTES.map((m) => (
                <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)} className={cn(chip(minutes === m), "justify-center px-1 text-sm")}>
                  {dailyLabel(m)}
                </button>
              ))}
            </div>
            <h3 className="mt-3 flex items-center gap-2 font-semibold">
              <Clock3 className="size-5" /> {t.timeTitle}
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(t.times) as Time[]).map((v) => (
                <button key={v} type="button" aria-pressed={time === v} onClick={() => setTime(v)} className={cn(chip(time === v), "justify-center px-1 text-sm")}>
                  {t.times[v]}
                </button>
              ))}
            </div>
          </>
        )}

        {step === "interests" && (
          <>
            {title(t.interestsTitle, t.interestsText)}
            <div className="flex flex-wrap gap-2">
              {interests.map((o) => {
                const on = picked.includes(o.value);
                return (
                  <button key={o.value} type="button" aria-pressed={on} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== o.value) : [...p, o.value]))} className={chip(on)}>
                    {on ? <Check className="size-4" /> : <BookOpenCheck className="size-4 opacity-50" />} {o.label}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === "done" && (
          <>
            <span className="grid size-14 place-items-center rounded-3xl bg-foreground text-background">
              <Target className="size-7" />
            </span>
            {title(t.doneTitle, t.doneText)}
            <ul className="flex flex-col gap-2">
              {type !== "general" && levelName && (
                <li className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft">
                  <GraduationCap className="size-5 shrink-0" />
                  <span className="font-medium">{type === "student" && group && hasGroups(level) ? t.doneSpace.replace("{level}", levelName).replace("{group}", t.groups[group]) : levelName}</span>
                </li>
              )}
              {type !== "general" && (choices ? chosen : subs).length > 0 && (
                <li className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft">
                  <BookOpenCheck className="size-5 shrink-0" />
                  <span className="font-medium">{t.doneSubjects.replace("{n}", nf((choices ? chosen : subs).length))}</span>
                </li>
              )}
              {goal && type !== "teacher" && (
                <li className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft">
                  <Target className="size-5 shrink-0" />
                  <span className="font-medium">{t.doneGoal.replace("{goal}", t.goals[goal].label)}</span>
                </li>
              )}
              {type === "student" && date && (
                <li className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft">
                  <CalendarClock className="size-5 shrink-0" />
                  <span className="font-medium">{t.doneCountdown}</span>
                </li>
              )}
              {minutes && type !== "teacher" && (
                <li className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft">
                  <Clock3 className="size-5 shrink-0" />
                  <span className="font-medium">{t.doneDaily.replace("{m}", dailyLabel(minutes))}</span>
                </li>
              )}
              <li className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft">
                <Sparkles className="size-5 shrink-0" />
                <span className="font-medium">{t.doneInterests.replace("{n}", nf(picked.length))}</span>
              </li>
            </ul>
            <p className="text-sm text-muted-foreground">{t.doneCustomize}</p>
          </>
        )}
      </div>

      {/* Phones: the buttons stay at the bottom of the screen (thumb reach); laptops: under the step. */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:backdrop-blur-none">
        {at > 0 ? (
          <button type="button" onClick={() => go(-1)} className="h-12 rounded-full px-5 text-sm font-semibold text-muted-foreground hover:bg-muted">
            {t.back}
          </button>
        ) : (
          <button
            type="button"
            onClick={async () => {
              if (!only) await skipOnboarding().catch(() => null);
              window.location.assign(next);
            }}
            className="h-12 rounded-full px-5 text-sm font-semibold text-muted-foreground hover:bg-muted"
          >
            {only ? t.back : t.skip}
          </button>
        )}
        {step === "done" || last ? (
          <button type="button" disabled={busy || !canNext} onClick={finish} className="h-12 min-w-36 rounded-full bg-foreground px-7 font-semibold text-background disabled:opacity-50">
            {busy ? "…" : last ? t.save : t.finish2}
          </button>
        ) : (
          <button type="button" disabled={!canNext} onClick={() => go(1)} className="h-12 min-w-36 rounded-full bg-foreground px-7 font-semibold text-background transition disabled:opacity-40">
            {t.next}
          </button>
        )}
      </div>
    </div>
  );
}
