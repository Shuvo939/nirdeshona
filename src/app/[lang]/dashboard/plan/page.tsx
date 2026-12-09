import type { Metadata } from "next";
import { Check, Gem, Minus, Sparkles } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { entitlements, FEATURES, FEATURE_KEYS, listPlans } from "@/lib/plans";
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
  const [{ plan, sub, rows }, all] = await Promise.all([entitlements(user.id), listPlans(true)]);
  const name = plan ? (bn ? plan.nameBn : plan.nameEn) : L.free;
  const tag = sub ? (sub.source === "trial" ? L.trial : sub.source === "scholarship" ? L.scholarship : sub.source === "admin" ? L.granted : null) : null;
  const per = { day: L.today, month: L.month, total: L.total };
  const live = rows.filter((r) => FEATURES[r.feature].live || r.credits > 0);
  const price = (p: (typeof all)[number]) =>
    p.priceBdt ? `৳${n(p.priceBdt)}${p.interval === "month" ? L.perMonth : p.interval === "year" ? L.perYear : ` ${L.once}`}` : L.free;

  return (
    <>
      <PageHero title={L.title} text={L.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: L.title }]} />
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pb-8">
        <section className="hero-pattern overflow-hidden rounded-3xl p-5 text-white sm:p-6">
          <p className="text-sm text-white/70">{L.current}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Gem className="size-6" />
            <h2 className="text-2xl font-bold">{name}</h2>
            {tag && <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">{tag}</span>}
          </div>
          <p className="mt-2 text-sm text-white/75">{sub?.endsAt ? L.until.replace("{d}", formatDate(sub.endsAt, lang)) : sub ? L.noEnd : (bn ? plan?.descriptionBn : plan?.descriptionEn) ?? ""}</p>
        </section>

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

        {all.length > 1 && (
          <section>
            <h2 className="mb-3 px-1 text-lg font-bold">{L.plans}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {all.map((p) => {
                const mine = p.id === plan?.id;
                return (
                  <li key={p.id} className={cn("flex flex-col rounded-3xl bg-card p-5 shadow-soft", mine && "ring-2 ring-foreground")}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold">{bn ? p.nameBn : p.nameEn}</h3>
                      {mine && <span className="rounded-full bg-foreground px-2.5 py-0.5 text-xs font-semibold text-background">{L.yours}</span>}
                    </div>
                    <p className="mt-1 text-2xl font-bold">{price(p)}</p>
                    {(bn ? p.descriptionBn : p.descriptionEn) && <p className="mt-1 text-sm text-muted-foreground">{bn ? p.descriptionBn : p.descriptionEn}</p>}
                    <p className="mt-4 text-xs font-semibold text-muted-foreground">{L.included}</p>
                    <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                      {FEATURE_KEYS.map((k) => {
                        const row = p.features.find((f) => f.feature === k);
                        const limit = row ? row.limit : FEATURES[k].free;
                        const on = limit === null || limit > 0;
                        return (
                          <li key={k} className={cn("flex items-start gap-2", !on && "text-muted-foreground")}>
                            {on ? <Check className="mt-0.5 size-4 shrink-0 text-success" /> : <Minus className="mt-0.5 size-4 shrink-0" />}
                            <span>
                              {bn ? FEATURES[k].bn : FEATURES[k].en}
                              {on && limit !== null && ` — ${n(limit)} ${per[FEATURES[k].period]}`}
                              {!FEATURES[k].live && <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[11px]">{L.later}</span>}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-muted px-4 py-3 text-sm">
          <Sparkles className="size-4 shrink-0" /> {L.soon}{" "}
          <Link href={href(lang, "/contact")} className="font-semibold underline">
            {L.contact}
          </Link>
        </p>
      </div>
    </>
  );
}
