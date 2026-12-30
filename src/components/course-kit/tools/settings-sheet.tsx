"use client";

import { useState, type ReactNode } from "react";

import { Minus, Plus, RotateCcw } from "@/components/icons";
import { READ_STEPS, setReadScale, storedReadScale, type ReadingSizeLabels } from "@/components/content/reading-size";
import { GroupTitle } from "@/components/course-kit/app-list";
import { useCoursePrefs } from "@/components/course-kit/prefs";
import { useTheme, type ThemeLabels } from "@/components/theme/theme";
import { useConfirm } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber } from "@/lib/i18n/config";
import { DEFAULTS, type IctSettings } from "@/lib/ict/prefs";
import { cn } from "@/lib/utils";

import { useKit } from "../kit-context";
import { BatchPick } from "../unit-order";
import type { ToolProps } from "./shared";

/** Everything a learner can set for the course, saved as it is changed (the account keeps it for every device). */
export default function SettingsSheet({ locale, T, close, onClose, theme: TH, sizes }: ToolProps & { theme: ThemeLabels; sizes: ReadingSizeLabels }) {
  const kit = useKit();
  const { settings: s, set } = useCoursePrefs();
  const { choice, set: setTheme } = useTheme();
  const [scale, setScale] = useState(storedReadScale);
  const [confirm, dialog] = useConfirm(locale);
  const S = T.set;
  const n = (x: number) => formatNumber(x, locale);
  const size = (v: number) => {
    setScale(v);
    setReadScale(v);
  };
  const toggle = (k: { [K in keyof IctSettings]: IctSettings[K] extends boolean ? K : never }[keyof IctSettings], title: string, text: string) => (
    <Row title={title} text={text}>
      <button type="button" role="switch" aria-checked={s[k]} aria-label={title} onClick={() => set({ [k]: !s[k] })} className={cn("relative h-8 w-14 shrink-0 rounded-full transition", s[k] ? "bg-go" : "bg-muted-foreground/40")}>
        <span className={cn("absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform", s[k] && "translate-x-6")} />
      </button>
    </Row>
  );
  const group = "divide-y divide-border rounded-2xl bg-card shadow-soft";
  return (
    <Overlay open onClose={onClose} side="full" title={T.settings} closeLabel={close} bodyClassName="course-ui bg-[var(--canvas)]">
      <div className="flex flex-col gap-6 px-4 pb-10 pt-5">
        <section>
          <GroupTitle>{S.goal}</GroupTitle>
          <div className={group}>
            <Row title={S.examDate} text={S.examDateText}>
              <input type="date" value={s.examDate ?? ""} onChange={(e) => set({ examDate: /^20\d\d-\d\d-\d\d$/.test(e.target.value) ? e.target.value : null })} aria-label={S.examDate} className="h-11 rounded-xl border border-border bg-background px-3 text-sm font-semibold" />
            </Row>
            {kit.batches && (
              <Row title={locale === "bn" ? "পরীক্ষার সাল" : "Exam year"} text={locale === "bn" ? "বইয়ের ইউনিট সেই সালের ক্রমে" : "The book's units in that year's order"}>
                <BatchPick locale={locale} bare />
              </Row>
            )}
            <Row title={S.daily} text={S.dailyText}>
              <span className="flex items-center gap-1 rounded-full bg-muted p-1">
                <button type="button" disabled={s.daily <= 1} onClick={() => set({ daily: s.daily - 1 })} aria-label={S.less} className="grid size-9 place-items-center rounded-full bg-card disabled:opacity-40"><Minus className="size-4" /></button>
                <span className="w-9 text-center font-bold tabular-nums" aria-live="polite">{n(s.daily)}</span>
                <button type="button" disabled={s.daily >= 6} onClick={() => set({ daily: s.daily + 1 })} aria-label={S.moreN} className="grid size-9 place-items-center rounded-full bg-card disabled:opacity-40"><Plus className="size-4" /></button>
              </span>
            </Row>
          </div>
        </section>

        <section>
          <GroupTitle>{S.reading}</GroupTitle>
          <div className={group}>
            <Row title={S.mode} text={s.mode === "revision" ? S.revisionText : S.fullText} stack>
              <Choice value={s.mode} onPick={(mode) => set({ mode })} label={S.mode} options={[["full", S.full], ["revision", S.revision]]} />
            </Row>
            <Row title={sizes.title} text={sizes.sizes[Math.max(0, READ_STEPS.indexOf(scale as (typeof READ_STEPS)[number]))]} stack>
              <Choice value={scale} onPick={size} label={sizes.title} options={READ_STEPS.map((v, i) => [v, <span key={v} style={{ fontSize: `${12 + i * 3}px` }}>A</span>, sizes.sizes[i]])} />
            </Row>
            <Row title={S.spacing} stack>
              <Choice value={s.spacing} onPick={(spacing) => set({ spacing })} label={S.spacing} options={[["tight", S.tight], ["normal", S.normal], ["roomy", S.roomy]]} />
            </Row>
            <Row title={TH.theme} stack>
              <Choice value={choice} onPick={setTheme} label={TH.theme} options={[["light", TH.light], ["dark", TH.dark], ["system", TH.system]]} />
            </Row>
            <Row title={S.warm} text={S.warmText}>
              <button type="button" role="switch" aria-checked={s.paper === "warm"} aria-label={S.warm} onClick={() => set({ paper: s.paper === "warm" ? "plain" : "warm" })} className={cn("relative h-8 w-14 shrink-0 rounded-full transition", s.paper === "warm" ? "bg-go" : "bg-muted-foreground/40")}>
                <span className={cn("absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform", s.paper === "warm" && "translate-x-6")} />
              </button>
            </Row>
            {toggle("motion", S.motion, S.motionText)}
          </div>
        </section>

        <section>
          <GroupTitle>{S.practiceTitle}</GroupTitle>
          <div className={group}>
            {toggle("practice", S.practice, S.practiceText)}
            {toggle("board", S.board, S.boardText)}
            {toggle("autoNext", S.autoNext, S.autoNextText)}
            {toggle("vibrate", S.vibrate, S.vibrateText)}
          </div>
        </section>

        <div className="grid gap-2">
          <button
            type="button"
            onClick={async () => {
              if (!(await confirm({ title: S.reset, text: S.resetText, confirmLabel: S.resetYes, icon: <RotateCcw className="size-5" /> }))) return;
              set(DEFAULTS);
              size(1);
              setTheme("system");
            }}
            className="h-12 rounded-2xl bg-card font-semibold shadow-soft"
          >
            {S.reset}
          </button>
        </div>
      </div>
      {dialog}
    </Overlay>
  );
}

function Row({ title, text, stack, children }: { title: string; text?: string; stack?: boolean; children: ReactNode }) {
  return (
    <div className={cn("px-4 py-3.5", stack ? "flex flex-col gap-2.5 sm:flex-row sm:items-center" : "flex items-center gap-3")}>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{title}</p>
        {text && <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{text}</p>}
      </div>
      {children}
    </div>
  );
}

function Choice<V extends string | number>({ value, onPick, label, options }: { value: V; onPick: (v: V) => void; label: string; options: (readonly [V, ReactNode, string?])[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex shrink-0 gap-1 rounded-xl bg-muted p-1 sm:w-72">
      {options.map(([v, text, name]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} aria-label={name} onClick={() => onPick(v)} className={cn("grid h-10 flex-1 place-items-center rounded-lg px-1 text-sm font-semibold transition", value === v ? "bg-card shadow-soft dark:bg-white/15" : "text-muted-foreground")}>
          {text}
        </button>
      ))}
    </div>
  );
}
