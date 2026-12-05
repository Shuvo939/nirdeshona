"use client";

import { BookOpenCheck, Check, GraduationCap, Presentation, Sparkles } from "lucide-react";
import { useState } from "react";

import { saveOnboarding, skipOnboarding } from "@/app/actions/account";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

type Type = "general" | "student" | "teacher";
type Group = "science" | "commerce" | "humanities";
type Option = { value: string; label: string };

/** Levels where Bangladeshi students choose a group. */
const GROUP_LEVELS = new Set(["ssc", "hsc", "admission"]);

export function OnboardingForm({
  locale,
  t,
  next,
  levels,
  interests,
  initial,
}: {
  locale: string;
  t: Dict["onboarding"];
  next: string;
  levels: Option[];
  interests: Option[];
  initial: { accountType: Type | null; levelSlug: string | null; groupSlug: Group | null; interests: string[] };
}) {
  const [step, setStep] = useState(1);
  const [type, setType] = useState<Type | null>(initial.accountType);
  const [level, setLevel] = useState<string | null>(initial.levelSlug);
  const [group, setGroup] = useState<Group | null>(initial.groupSlug);
  const [picked, setPicked] = useState<string[]>(initial.interests);
  const [busy, setBusy] = useState(false);
  const student = type === "student";
  // Students answer all three steps; others skip the class step.
  const steps = student ? [1, 2, 3] : [1, 3];
  const at = steps.indexOf(step);

  const go = (d: 1 | -1) => setStep(steps[Math.min(steps.length - 1, Math.max(0, at + d))]);
  const canNext = step === 1 ? !!type : step === 2 ? !!level && (!GROUP_LEVELS.has(level) || !!group) : picked.length > 0;

  async function finish() {
    if (!type) return;
    setBusy(true);
    const res = await saveOnboarding({ accountType: type, levelSlug: student ? level : null, groupSlug: student && level && GROUP_LEVELS.has(level) ? group : null, interests: picked });
    if (res?.ok) window.location.assign(next);
    else setBusy(false);
  }

  const card = (active: boolean) =>
    cn(
      "flex w-full items-center gap-4 rounded-3xl border bg-card p-4 text-left shadow-soft transition sm:p-5",
      active ? "border-primary ring-4 ring-primary/10" : "border-border hover:border-primary/40",
    );
  const chip = (active: boolean) =>
    cn(
      "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition",
      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40",
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold text-muted-foreground">{t.step.replace("{n}", (at + 1).toLocaleString(locale === "bn" ? "bn-BD" : "en-US"))}</span>
        <div className="flex flex-1 gap-1.5">
          {steps.map((s, i) => (
            <span key={s} className={cn("h-1.5 flex-1 rounded-full", i <= at ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
      </div>

      {step === 1 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold text-brand-deep">{t.whoTitle}</h2>
          {(
            [
              ["general", Sparkles],
              ["student", GraduationCap],
              ["teacher", Presentation],
            ] as const
          ).map(([v, Ico]) => (
            <button key={v} type="button" aria-pressed={type === v} onClick={() => setType(v)} className={card(type === v)}>
              <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", type === v ? "bg-primary text-primary-foreground" : "bg-secondary text-primary")}>
                <Ico className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{t.types[v].label}</span>
                <span className="block text-sm text-muted-foreground">{t.types[v].text}</span>
              </span>
              {type === v && <Check className="size-5 shrink-0 text-primary" />}
            </button>
          ))}
          {type === "teacher" && <p className="rounded-2xl bg-accent-soft p-3 text-sm text-brand-deep">{t.teacherNote}</p>}
        </section>
      )}

      {step === 2 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold text-brand-deep">{t.levelTitle}</h2>
          <div className="flex flex-wrap gap-2">
            {levels.map((l) => (
              <button key={l.value} type="button" aria-pressed={level === l.value} onClick={() => setLevel(l.value)} className={chip(level === l.value)}>
                {l.label}
              </button>
            ))}
          </div>
          {level && GROUP_LEVELS.has(level) && (
            <>
              <h3 className="mt-2 font-semibold">{t.groupTitle}</h3>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(t.groups) as Group[]).map((g) => (
                  <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={chip(group === g)}>
                    {t.groups[g]}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {step === 3 && (
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-semibold text-brand-deep">{t.interestsTitle}</h2>
            <p className="text-sm text-muted-foreground">{t.interestsText}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {interests.map((o) => {
              const on = picked.includes(o.value);
              return (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked((p) => (on ? p.filter((x) => x !== o.value) : [...p, o.value]))}
                  className={chip(on)}
                >
                  {on ? <Check className="size-4" /> : <BookOpenCheck className="size-4 opacity-60" />} {o.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-border pt-5">
        {at > 0 ? (
          <button type="button" onClick={() => go(-1)} className="rounded-full px-5 py-3 text-sm font-semibold text-muted-foreground hover:bg-muted">
            {t.back}
          </button>
        ) : (
          <button
            type="button"
            onClick={async () => {
              await skipOnboarding().catch(() => null);
              window.location.assign(next);
            }}
            className="rounded-full px-5 py-3 text-sm font-semibold text-muted-foreground hover:bg-muted"
          >
            {t.skip}
          </button>
        )}
        {at < steps.length - 1 ? (
          <button type="button" disabled={!canNext} onClick={() => go(1)} className="rounded-full bg-primary px-7 py-3 font-semibold text-primary-foreground disabled:opacity-50">
            {t.next}
          </button>
        ) : (
          <button type="button" disabled={!canNext || busy} onClick={finish} className="rounded-full bg-primary px-7 py-3 font-semibold text-primary-foreground disabled:opacity-50">
            {busy ? "…" : t.finish}
          </button>
        )}
      </div>
    </div>
  );
}
