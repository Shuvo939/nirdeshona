import type { Metadata } from "next";
import { ArrowRight, Check, Gem, Sparkles, X } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { entitlements, FEATURES } from "@/lib/plans";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/**
 * My plan: the plan and its validity, what it includes (on/off features such as ad-free), and how
 * much of each counted feature is left — today's and this month's in their own groups.
 */
export default async function MyPlanPage({ params }: PageProps<"/[lang]/dashboard/plan">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/plan`);
  const t = getDict(lang);
  const L = t.plan;
  const bn = lang === "bn";
  const n = (v: number) => formatNumber(v, lang);
  const { plan, sub, rows } = await entitlements(user.id);
  const name = plan ? (bn ? plan.nameBn : plan.nameEn) : L.free;
  const tag = sub ? (sub.source === "trial" ? L.trial : sub.source === "scholarship" ? L.scholarship : sub.source === "admin" ? L.granted : null) : null;
  const live = rows.filter((r) => FEATURES[r.feature].live || r.credits > 0);
  // "total" features are switches (ad-free): on when the plan gives any amount, or no limit at all.
  const flags = live.filter((r) => FEATURES[r.feature].period === "total");
  const groups = (["day", "month"] as const).map((period) => ({ period, rows: live.filter((r) => FEATURES[r.feature].period === period) })).filter((g) => g.rows.length);

  return (
    <>
      <PageHero title={L.title} text={L.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: L.title }]} compact />
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-8">
        <section className="overflow-hidden rounded-3xl bg-card shadow-soft p-5 text-foreground sm:p-6" data-plan-hero>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">{L.current}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Gem className="size-6" />
                <h2 className="font-display text-3xl font-bold">{name}</h2>
                {tag && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{tag}</span>}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {sub?.endsAt ? L.until.replace("{d}", formatDate(sub.endsAt, lang)) : sub ? L.noEnd : ((bn ? plan?.descriptionBn : plan?.descriptionEn) ?? "")}
              </p>
            </div>
            <Link href={href(lang, "/pricing")} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              <Sparkles className="size-4" /> {L.seeAll} <ArrowRight className="size-4" />
            </Link>
          </div>
          {flags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4" aria-label={L.inPlan}>
              {flags.map((r) => {
                const on = r.limit === null || r.limit > 0 || r.credits > 0;
                const f = FEATURES[r.feature];
                return (
                  <li
                    key={r.feature}
                    data-flag={r.feature}
                    className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold", on ? "bg-muted" : "bg-muted text-muted-foreground")}
                  >
                    {on ? <Check className="size-3.5" /> : <X className="size-3.5" />}
                    {bn ? f.bn : f.en}
                    <span className="sr-only">: {on ? L.yes : L.no}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {groups.map((g) => (
          <section key={g.period} className="rounded-3xl bg-card p-5 shadow-soft sm:p-6" data-usage={g.period}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">{g.period === "day" ? L.dayUse : L.monthUse}</h2>
              <p className="text-xs text-muted-foreground">{g.period === "day" ? L.resets : L.resetsMonth}</p>
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
              {g.rows.map((r) => {
                const f = FEATURES[r.feature];
                const pct = r.limit ? Math.min(100, Math.round((r.used / r.limit) * 100)) : 0;
                const out = r.remaining === 0;
                return (
                  <li key={r.feature} className="min-w-0 rounded-2xl bg-muted/60 p-3.5 sm:p-4">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug">{bn ? f.bn : f.en}</p>
                    <p className={cn("mt-1.5 text-lg font-bold leading-tight tabular-nums", out && "text-danger")}>
                      {r.remaining === null ? L.unlimited : out ? (g.period === "day" ? L.usedUp : L.usedUpMonth) : L.leftShort.replace("{n}", n(r.remaining))}
                    </p>
                    {r.limit !== null && r.limit > 0 && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background" role="progressbar" aria-valuenow={r.used} aria-valuemin={0} aria-valuemax={r.limit}>
                        <div className={cn("h-full rounded-full", out ? "bg-danger" : pct > 80 ? "bg-warning" : "bg-foreground")} style={{ width: `${pct}%` }} />
                      </div>
                    )}
                    <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                      {r.limit !== null && L.of.replace("{used}", n(r.used)).replace("{limit}", n(r.limit))}
                      {r.credits > 0 && `${r.limit !== null ? " · " : ""}${L.credits.replace("{n}", n(r.credits))}`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <p className="flex items-start gap-2.5 rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed">
          <Sparkles className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-semibold">{L.upgrade}</span> {L.soon}{" "}
            <Link href={href(lang, "/contact")} className="font-semibold underline">
              {L.contact}
            </Link>
          </span>
        </p>
      </div>
    </>
  );
}
