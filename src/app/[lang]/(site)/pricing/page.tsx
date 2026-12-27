import type { Metadata } from "next";
import { Check, ChevronDown, Gift, ShieldCheck, Sparkles, X } from "@/components/icons";
import { notFound } from "next/navigation";

import { TrialButton } from "@/components/pricing/trial-button";
import Link from "@/components/ui/link";
import { Eyebrow, PageHero } from "@/components/ui/page-hero";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { FEATURE_KEYS, FEATURES, listPlans } from "@/lib/plans";
import { perMonth, savedPercent, termLabel } from "@/lib/plans/price";
import { cn, href } from "@/lib/utils";

// Plans change rarely; saving a plan revalidates this page.
export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/pricing">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.pricing.title, description: t.pricing.text, alternates: { canonical: `/${lang}/pricing`, languages: { bn: "/bn/pricing", en: "/en/pricing" } } };
}

export default async function PricingPage({ params }: PageProps<"/[lang]/pricing">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const P = t.pricing;
  const bn = lang === "bn";
  const n = (v: number) => formatNumber(v, lang);
  const all = await listPlans(true).catch(() => []);
  const paid = all.filter((p) => p.interval !== "free" && p.priceBdt > 0);
  const pricingPath = href(lang, "/pricing");
  // The AI limits side by side, read from the plans themselves (the featured plan stands for Pro).
  const free = all.find((p) => p.interval === "free");
  const pro = paid.find((p) => p.featured) ?? paid[0];
  const limitOf = (p: (typeof all)[number] | undefined, k: (typeof FEATURE_KEYS)[number]) => {
    const row = p?.features.find((f) => f.feature === k);
    const limit = row ? row.limit : FEATURES[k].free;
    return limit === null ? P.noLimit : (FEATURES[k].period === "day" ? P.perDay : P.perMonthN).replace("{n}", n(limit));
  };
  const limits = pro ? FEATURE_KEYS.filter((k) => k.startsWith("ai.") && FEATURES[k].live).map((k) => ({ k, name: bn ? FEATURES[k].bn : FEATURES[k].en, free: limitOf(free, k), pro: limitOf(pro, k) })) : [];
  const loginHref = `${href(lang, "/login")}?next=${encodeURIComponent(pricingPath)}`;
  const trialLabels = { starting: P.starting, on: P.trialOn, used: P.trialUsed, running: P.trialRunning, failed: P.failed };

  return (
    <>
      <PageHero eyebrow={<Eyebrow>{P.eyebrow}</Eyebrow>} title={P.title} text={P.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: P.title }]} />
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-10 sm:gap-14">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paid.map((p) => {
            const save = savedPercent(p);
            const monthly = perMonth(p);
            return (
              <li
                key={p.id}
                className={cn(
                  "relative flex flex-col rounded-3xl bg-card p-6 shadow-soft",
                  p.featured && "dark bg-background text-foreground ring-1 ring-border lg:-my-2 lg:py-8",
                )}
              >
                {p.featured && (
                  <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-bold text-background">
                    <Sparkles className="size-3.5" /> {P.popular}
                  </span>
                )}
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">{bn ? p.nameBn : p.nameEn}</h2>
                  {save > 0 && <span className="rounded-full bg-success px-2.5 py-0.5 text-xs font-bold text-background">{P.save.replace("{n}", n(save))}</span>}
                </div>
                <p className="mt-1 min-h-10 text-sm text-muted-foreground">{bn ? p.descriptionBn : p.descriptionEn}</p>
                <div className="mt-4 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-4xl font-bold tracking-tight">৳{n(p.priceBdt)}</span>
                  <span className="text-sm text-muted-foreground">{termLabel(p, t.plan, n)}</span>
                  {p.compareBdt && p.compareBdt > p.priceBdt && <s className="text-sm text-muted-foreground">৳{n(p.compareBdt)}</s>}
                </div>
                <p className="mt-1 h-5 text-sm font-semibold">{monthly && (p.interval !== "month" || p.intervalCount > 1) ? P.monthly.replace("{n}", n(monthly)) : ""}</p>
                {p.trialDays > 0 && (
                  <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Gift className="size-4" /> {P.trialDays.replace("{n}", n(p.trialDays))}
                  </p>
                )}
                <div className="mt-4 flex flex-col gap-2 pt-1">
                  {p.trialDays > 0 && (
                    <TrialButton
                      planId={p.id}
                      label={P.startTrial}
                      labels={trialLabels}
                      loginHref={loginHref}
                      doneHref={href(lang, "/dashboard/plan")}
                      className={cn(
                        "h-11 rounded-full px-5 text-[15px] font-semibold transition",
                        p.featured ? "bg-white text-black hover:bg-white/90" : "bg-foreground text-background hover:opacity-90",
                      )}
                    />
                  )}
                  <Link
                    href={`${href(lang, "/contact")}?topic=premium&plan=${p.slug}`}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-border px-5 text-[15px] font-semibold transition hover:bg-foreground/[0.05]"
                  >
                    {P.contact}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>

        <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold">{P.freeTitle}</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{P.freeText}</p>
          </div>
          <Link href={href(lang, "/signup")} className="inline-flex h-11 shrink-0 items-center rounded-full border border-border px-5 text-[15px] font-semibold transition hover:bg-foreground/[0.05]">
            {P.freeCta}
          </Link>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-card p-6 shadow-soft sm:p-8">
            <h2 className="text-xl font-bold">{P.allTitle}</h2>
            <ul className="mt-5 flex flex-col gap-3">
              {P.all.map((line) => (
                <li key={line} className="flex items-start gap-3 text-[15px]">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-success/15 text-success">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
            {limits.length > 0 && (
              <div className="mt-6 overflow-hidden rounded-2xl border border-border" data-ai-limits>
                <table className="w-full text-sm">
                  <thead className="bg-muted/60 text-left">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">{P.limitsTitle}</th>
                      <th className="px-3 py-2.5 font-semibold text-muted-foreground">{P.freePlan}</th>
                      <th className="px-3 py-2.5 font-bold">{P.proPlan}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {limits.map((r) => (
                      <tr key={r.k} className="border-t border-border">
                        <td className="px-3 py-2.5">{r.name}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-muted-foreground">{r.free}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-semibold tabular-nums">{r.pro}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="rounded-3xl bg-card p-6 shadow-soft sm:p-8">
            <h2 className="text-xl font-bold">{P.whyTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{P.whyText}</p>
            <div className="mt-5 overflow-hidden rounded-2xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">
                      <span className="sr-only">{lang === "en" ? "Feature" : "সুবিধা"}</span>
                    </th>
                    <th className="px-3 py-2.5 font-bold">{P.us}</th>
                    <th className="px-3 py-2.5 font-semibold text-muted-foreground">{P.them}</th>
                  </tr>
                </thead>
                <tbody>
                  {P.rows.map(([k, us, them]) => (
                    <tr key={k} className="border-t border-border align-top">
                      <td className="px-3 py-2.5 text-muted-foreground">{k}</td>
                      <td className="px-3 py-2.5 font-semibold">
                        <span className="inline-flex items-start gap-1.5">
                          <Check className="mt-0.5 size-4 shrink-0 text-success" />
                          {us}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        <span className="inline-flex items-start gap-1.5">
                          <X className="mt-0.5 size-4 shrink-0 text-danger/70" />
                          {them}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-3xl">
          <h2 className="mb-4 text-xl font-bold">{P.faqTitle}</h2>
          <div className="flex flex-col gap-2">
            {P.faq.map(([q, a]) => (
              <details key={q} className="group rounded-2xl bg-card px-5 py-4 shadow-soft">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                  {q}
                  <ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-[15px] text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 flex items-start gap-2 rounded-2xl bg-muted px-4 py-3 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" /> {P.buySoon}
          </p>
        </section>
      </div>
    </>
  );
}
