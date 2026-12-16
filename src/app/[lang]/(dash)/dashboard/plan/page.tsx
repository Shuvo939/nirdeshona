import type { Metadata } from "next";
import { ArrowRight, Gem, Sparkles } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { entitlements, FEATURES } from "@/lib/plans";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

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
  const per = { day: L.today, month: L.month, total: L.total };
  const live = rows.filter((r) => FEATURES[r.feature].live || r.credits > 0);

  return (
    <>
      <PageHero title={L.title} text={L.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: L.title }]} />
      <div className="mx-auto grid max-w-5xl gap-4 px-4 pb-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-4">
          <section className="hero-pattern overflow-hidden rounded-3xl p-5 text-white sm:p-6">
            <p className="text-sm text-white/70">{L.current}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Gem className="size-6" />
              <h2 className="text-2xl font-bold">{name}</h2>
              {tag && <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">{tag}</span>}
            </div>
            <p className="mt-2 text-sm text-white/75">{sub?.endsAt ? L.until.replace("{d}", formatDate(sub.endsAt, lang)) : sub ? L.noEnd : (bn ? plan?.descriptionBn : plan?.descriptionEn) ?? ""}</p>
          </section>
          <Link href={href(lang, "/pricing")} className="flex items-center justify-between gap-3 rounded-3xl bg-card p-5 font-semibold shadow-soft transition hover:shadow-hover">
            <span className="flex items-center gap-2">
              <Sparkles className="size-5" /> {L.seeAll}
            </span>
            <ArrowRight className="size-5" />
          </Link>

          <p className="flex items-start gap-2.5 rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed">
            <Sparkles className="mt-0.5 size-4 shrink-0" />
            <span>
              {L.soon}{" "}
              <Link href={href(lang, "/contact")} className="font-semibold underline">
                {L.contact}
              </Link>
            </span>
          </p>
        </div>
        <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
          <h2 className="text-lg font-bold">{L.usage}</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {live.map((r) => {
              const f = FEATURES[r.feature];
              const pct = r.limit ? Math.min(100, Math.round((r.used / r.limit) * 100)) : 0;
              const out = r.remaining === 0;
              return (
                <li key={r.feature}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold">{bn ? f.bn : f.en}</span>
                    <span className={cn("shrink-0 text-sm tabular-nums", out ? "font-semibold text-danger" : "text-muted-foreground")}>
                      {r.limit === null
                        ? L.unlimited
                        : `${L.of.replace("{used}", n(r.used)).replace("{limit}", n(r.limit))} ${per[f.period]}`}
                    </span>
                  </div>
                  {r.limit !== null && r.limit > 0 && (
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full transition-all", out ? "bg-danger" : pct > 80 ? "bg-warning" : "bg-foreground")} style={{ width: `${pct}%` }} />
                    </div>
                  )}
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {r.remaining === null ? "" : out ? L.none : L.left.replace("{n}", n(r.remaining))}
                    {r.credits > 0 && ` · ${L.credits.replace("{n}", n(r.credits))}`}
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">{L.resets}</p>
        </section>
      </div>
    </>
  );
}
