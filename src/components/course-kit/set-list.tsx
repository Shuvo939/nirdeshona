"use client";

import { AppList, AppRow } from "@/components/course-kit/app-list";
import { useCourseMe } from "@/components/course-kit/me";
import { Lock } from "@/components/icons";
import { setScore, type SetItem, type SetRow } from "@/lib/course-kit/sets";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const LEVEL = { bn: ["", "সহজ", "মাঝারি", "বোর্ড মান"], en: ["", "Easy", "Medium", "Board level"] };

/** The sets of one question, each with the learner's best result. */
export function SetList({ rows, base, locale, item }: { rows: SetRow[]; base: string; locale: Locale; item: Pick<SetItem, "each" | "marks" | "write"> }) {
  const { me, enrolled, setLocked } = useCourseMe();
  return (
    <AppList cols ordered>
      {rows.map((s) => {
        const got = me?.lessons[s.key];
        const full = got && got.best === got.total;
        return (
          <AppRow
            key={s.slug}
            href={`${base}/tests/${s.slug}`}
            lead={<span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums", full ? "bg-success text-background" : "bg-muted")}>{locale === "bn" ? formatNumber(s.n, "bn") : Number(s.slug.slice(-2))}</span>}
            title={<span lang="en">{s.title}</span>}
            sub={LEVEL[locale][s.level]}
            trail={got ? <span className="shrink-0 rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold tabular-nums text-success">{formatNumber(setScore(item, got.best, got.total).score, locale)}/{formatNumber(setScore(item, got.best, got.total).marks, locale)}</span> : setLocked(s.n) ? <Lock className="size-4 shrink-0 text-muted-foreground" aria-label={enrolled ? ICT_PRO[locale].badge : ICT_PRO[locale].enrol.badge} /> : null}
          />
        );
      })}
    </AppList>
  );
}
