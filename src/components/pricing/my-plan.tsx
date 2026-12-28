"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { Check, Crown } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { shopText, untilText } from "@/lib/i18n/shop";
import type { MemberPlan } from "@/lib/plans/member-rules";

/*
 * The pricing page is the same cached page for everyone. This asks once, for members only, what
 * they already have, so nobody is offered a trial they used, a plan that runs or a course they own.
 */
const Ctx = createContext<MemberPlan | null>(null);
export const useMyPlan = () => useContext(Ctx);

export function MyPlanProvider({ children }: { children: ReactNode }) {
  const { user } = useAccount();
  const uid = user?.id;
  const [mine, setMine] = useState<{ uid: string; plan: MemberPlan } | null>(null);
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    fetch("/api/me/plan", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<MemberPlan>) : null))
      .then((plan) => alive && plan && setMine({ uid, plan }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [uid]);
  return <Ctx.Provider value={mine && mine.uid === uid ? mine.plan : null}>{children}</Ctx.Provider>;
}

/** Shown to guests and to members who can still start a trial. */
export function IfTrial({ children }: { children: ReactNode }) {
  const mine = useMyPlan();
  return !mine || mine.trial === "ok" ? <>{children}</> : null;
}

/** On the plan that runs now: says so, with its last day. */
export function CurrentPlan({ planId, lang }: { planId: string; lang: Locale }) {
  const p = useMyPlan()?.plan;
  if (!p || p.id !== planId) return null;
  const T = shopText(lang);
  return (
    <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-success/15 px-3 py-2 text-sm font-semibold text-success" data-current-plan>
      <Check className="size-4 shrink-0" strokeWidth={3} /> {p.trial ? T.trialRunning : T.planRunning}
      {p.endsAt && <span className="font-normal">· {untilText(p.endsAt, lang)}</span>}
    </p>
  );
}

/** The buy button's words: a running plan or course is made longer, not bought again. */
export function BuyLabel({ planId, course, lang }: { planId?: string; course?: string; lang: Locale }) {
  const mine = useMyPlan();
  const T = shopText(lang);
  const has = (planId && mine?.plan?.id === planId && !mine.plan.trial) || (course && mine?.courses.some((c) => c.slug === course));
  return <>{has ? T.extend : T.buy}</>;
}

/** Beside the free plan, for members: what they are on now, and the way to their plan page. */
export function MemberFree({ lang }: { lang: Locale }) {
  const mine = useMyPlan();
  const T = shopText(lang);
  const p = mine?.plan;
  return (
    <>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{p ? T.onPlan.replace("{plan}", lang === "bn" ? p.nameBn : p.nameEn) : T.onFree}</p>
      <Link href={`/${lang}/dashboard/plan`} className="mt-4 inline-flex h-11 w-fit shrink-0 items-center gap-2 rounded-full border border-border px-5 text-[15px] font-semibold transition hover:bg-foreground/[0.05]">
        <Crown className="size-4" /> {T.myPlan}
      </Link>
    </>
  );
}
