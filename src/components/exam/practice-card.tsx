"use client";

import { Bookmark, ClipboardCheck, Flame, Target } from "lucide-react";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

type Summary = { attempts: number; answered: number; correct: number; streak: number };
type Labels = { streak: string; accuracy: string; taken: string; savedQuestions: string; savedQuestionsText: string };

/**
 * Practice progress beside "Build your own quiz" on /exams. Signed-in readers with attempts see
 * their streak, accuracy and count; everyone else sees the saved-questions card.
 */
export function PracticeCard({ locale, labels }: { locale: Locale; labels: Labels }) {
  const { user } = useAccount();
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetch("/api/exams/practice-summary", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ summary: Summary | null }>) : { summary: null }))
      .then((d) => alive && setSummary(d.summary))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user]);

  const n = (v: number) => formatNumber(v, locale);
  if (user && summary && summary.attempts > 0) {
    const pct = summary.answered ? Math.round((summary.correct / summary.answered) * 100) : 0;
    return (
      <Link href={href(locale, "/dashboard")} className="grid grid-cols-3 gap-2 rounded-3xl border border-border bg-card p-4 text-center shadow-soft hover:border-primary/30">
        <span>
          <Flame className="mx-auto size-5 text-accent" />
          <span className="mt-1 block font-display text-2xl">{n(summary.streak)}</span>
          <span className="text-xs text-muted-foreground">{labels.streak}</span>
        </span>
        <span>
          <Target className="mx-auto size-5 text-primary" />
          <span className="mt-1 block font-display text-2xl">{n(pct)}%</span>
          <span className="text-xs text-muted-foreground">{labels.accuracy}</span>
        </span>
        <span>
          <ClipboardCheck className="mx-auto size-5 text-primary" />
          <span className="mt-1 block font-display text-2xl">{n(summary.attempts)}</span>
          <span className="text-xs text-muted-foreground">{labels.taken}</span>
        </span>
      </Link>
    );
  }
  return (
    <Link href={href(locale, user ? "/exams/saved" : "/login")} className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft hover:border-primary/30">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
        <Bookmark className="size-6" />
      </span>
      <span>
        <span className="block font-semibold">{labels.savedQuestions}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{labels.savedQuestionsText}</span>
      </span>
    </Link>
  );
}
