import type { Metadata } from "next";
import { Check, ChevronDown, Coins, Gift, ShieldCheck, Sparkles } from "@/components/icons";
import { notFound } from "next/navigation";

import { BuyButton, Checkout } from "@/components/pricing/checkout";
import { BuyLabel, CurrentPlan, IfTrial, MemberFree, MyPlanProvider } from "@/components/pricing/my-plan";
import { Shelf } from "@/components/pricing/shelf";
import { TrialButton } from "@/components/pricing/trial-button";
import Link from "@/components/ui/link";
import { Eyebrow, PageHero } from "@/components/ui/page-hero";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { ACTIONS, creditPriceList } from "@/lib/credits";
import { creditText } from "@/lib/i18n/credits";
import { shopText } from "@/lib/i18n/shop";
import { activePacks, onSale, partsPrice, paymentHow, shelf, termOf } from "@/lib/purchases";
import { courseAudience } from "@/lib/purchases/audience";
import { listPlans } from "@/lib/plans";
import { perMonth, planMonths, savedPercent, termLabel } from "@/lib/plans/price";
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
  // What a month's credits can do, Free beside Pro (every Pro plan has the same number).
  const free = all.find((p) => p.interval === "free");
  const pro = paid.find((p) => p.featured) ?? paid[0];
  const prices = await creditPriceList().catch(() => null);
  const C = creditText(lang);
  const S = shopText(lang);
  const [packs, how, shop] = await Promise.all([activePacks().catch(() => []), paymentHow().catch(() => ({ bn: "", en: "" })), shelf().catch(() => ({ courses: [], packages: [] }))]);
  const courses = shop.courses.filter((c) => onSale(c));
  const packages = shop.packages.map((p) => ({ p, name: bn ? p.nameBn : p.nameEn, inside: p.courseIds.map((id) => shop.courses.find((c) => c.id === id)!) }));
  const rows = prices ? (["tutor", "pdf", "grade", "writing", "summary", "quiz5", "coach"] as const).map((k) => ({ k, name: ACTIONS[k][lang], cost: prices[k], free: Math.floor((free?.credits ?? 0) / prices[k]), pro: Math.floor((pro?.credits ?? 0) / prices[k]) })) : [];
  // FAQ answers name the longest plan and its price from the plans themselves.
  const longest = [...paid].sort((a, b) => (planMonths(b) ?? 0) - (planMonths(a) ?? 0))[0];
  const fill = (text: string) => text.replace("{year}", longest ? (bn ? longest.nameBn : longest.nameEn) : "").replace("{m}", longest ? n(perMonth(longest) ?? longest.priceBdt) : "");
  const loginHref = `${href(lang, "/login")}?next=${encodeURIComponent(pricingPath)}`;
  const trialLabels = { starting: P.starting, on: P.trialOn, used: P.trialUsed, running: P.trialRunning, failed: P.failed };

  return (
    <MyPlanProvider>
      <PageHero eyebrow={<Eyebrow>{P.eyebrow}</Eyebrow>} title={P.title} text={P.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: P.title }]} />
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-10 sm:gap-14">
        <Shelf
          lang={lang}
          packages={packages.map(({ p, name, inside }) => ({ id: p.id, audience: p.audience, name, text: bn ? p.textBn : p.textEn, price: p.priceBdt!, apart: partsPrice(p, { plans: paid, packs, courses: shop.courses }), courses: inside.map((c) => ({ slug: c.slug, title: c.title })), proDays: p.proDays, credits: p.credits, featured: p.featured, ...termOf(p) }))}
          courses={courses.map((c) => ({ id: c.id, audience: courseAudience(c.category), slug: c.slug, title: c.title, text: c.subtitle, price: c.priceBdt!, was: c.compareBdt, ...termOf(c) }))}
        />
        <section id="plans" className="scroll-mt-24">
        {(packages.length > 0 || courses.length > 0) && (
          <div className="mb-6">
            <h2 className="text-xl font-bold">{S.plansTitle}</h2>
            <p className="mt-1 max-w-3xl text-[15px] text-muted-foreground">{S.plansText}</p>
          </div>
        )}
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {paid.map((p) => {
            const save = savedPercent(p);
            const monthly = perMonth(p);
            return (
              <li
                key={p.id}
                className={cn(
                  "relative flex flex-col rounded-3xl bg-card p-6 shadow-soft",
                  p.featured && "dark bg-background text-foreground ring-1 ring-border xl:-my-2 xl:py-8",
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
                {p.credits > 0 && (
                  <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium">
                    <Coins className="size-4" /> {C.perMonth.replace("{n}", n(p.credits))}
                  </p>
                )}
                <CurrentPlan planId={p.id} lang={lang} />
                {p.trialDays > 0 && (
                  <IfTrial>
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Gift className="size-4" /> {P.trialDays.replace("{n}", n(p.trialDays))}
                    </p>
                  </IfTrial>
                )}
                <div className="mt-4 flex flex-col gap-2 pt-1">
                  {p.trialDays > 0 && (
                    <IfTrial>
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
                    </IfTrial>
                  )}
                  <BuyButton
                    start={{ planId: p.id }}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-border px-5 text-[15px] font-semibold transition hover:bg-foreground/[0.05]"
                  >
                    <BuyLabel planId={p.id} lang={lang} />
                  </BuyButton>
                </div>
              </li>
            );
          })}
        </ul>
        </section>

        {packs.length > 0 && (
          <section id="packs" className="scroll-mt-24">
            <h2 className="text-xl font-bold">{S.packsTitle}</h2>
            <p className="mt-1 max-w-3xl text-[15px] text-muted-foreground">{S.packsText}</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-4">
              {packs.map((p) => (
                <li key={p.id} className="flex items-center gap-4 rounded-3xl bg-card p-5 shadow-soft sm:flex-col sm:items-stretch sm:p-6">
                  <div className="min-w-0 flex-1">
                    <h3 className="flex items-center gap-1.5 font-sans text-base font-semibold">
                      <Coins className="size-4 shrink-0" /> {S.packCredits.replace("{n}", n(p.credits))}
                    </h3>
                    <p className="mt-1 text-2xl font-bold tabular-nums sm:mt-3 sm:text-3xl">৳{n(p.priceBdt)}</p>
                    <p className="text-sm text-muted-foreground">{p.days === 365 ? S.packYear : S.packDays.replace("{n}", n(p.days))}</p>
                  </div>
                  <BuyButton start={{ packId: p.id }} className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-border px-6 text-[15px] font-semibold transition hover:bg-foreground/[0.05]">
                    {S.buy}
                  </BuyButton>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="member-only rounded-3xl bg-card p-6 shadow-soft">
          <h2 className="text-lg font-bold">{P.freeTitle}</h2>
          <MemberFree lang={lang} />
        </section>
        <section className="guest-only flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center">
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
          </div>
          {pro && rows.length > 0 && (
            <div className="self-start overflow-hidden rounded-3xl bg-card shadow-soft" data-ai-limits>
              <h2 className="px-5 pt-5 text-xl font-bold sm:px-6 sm:pt-6">{C.tableTitle}</h2>
              <table className="mt-3 w-full text-sm">
                <thead className="bg-muted/60 text-left">
                  <tr>
                    <th className="py-2.5 pl-5 pr-2 font-semibold sm:pl-6">{C.monthly}</th>
                    <th className="px-2 py-2.5 text-right font-semibold text-muted-foreground">
                      {P.freePlan}
                      <span className="block text-base font-bold tabular-nums">{n(free?.credits ?? 0)}</span>
                    </th>
                    <th className="py-2.5 pl-2 pr-5 text-right font-semibold sm:pr-6">
                      {P.proPlan}
                      <span className="block text-base font-bold tabular-nums">{n(pro.credits)}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.k} className="border-t border-border">
                      <td className="py-2.5 pl-5 pr-2 sm:pl-6">
                        {r.name} <span className="text-xs text-muted-foreground">({C.costShort.replace("{n}", n(r.cost))})</span>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-muted-foreground">{n(r.free)}</td>
                      <td className="py-2.5 pl-2 pr-5 text-right font-semibold tabular-nums sm:pr-6">{n(r.pro)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-border px-5 py-4 text-sm text-muted-foreground sm:px-6">
                {pro.trialCredits > 0 && C.trialNote.replace("{n}", n(pro.trialCredits))} {C.free}: {C.freeList}
              </p>
            </div>
          )}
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
                <p className="mt-2 text-[15px] text-muted-foreground">{fill(a)}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 flex items-start gap-2 rounded-2xl bg-muted px-4 py-3 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" /> {P.buyNote}
          </p>
        </section>
        <Checkout
          lang={lang}
          plans={paid.map((p) => ({ id: p.id, name: bn ? p.nameBn : p.nameEn, term: termLabel(p, t.plan, n), price: p.priceBdt }))}
          packs={packs.map((p) => ({ id: p.id, credits: p.credits, price: p.priceBdt }))}
          courses={courses.map((c) => ({ id: c.id, slug: c.slug, name: c.title, price: c.priceBdt!, ...termOf(c) }))}
          packages={packages.map(({ p, name }) => ({ id: p.id, slug: p.slug, name, price: p.priceBdt!, courseIds: p.courseIds, pro: p.proDays > 0, ...termOf(p) }))}
          how={(bn ? how.bn || how.en : how.en || how.bn).trim()}
        />
      </div>
    </MyPlanProvider>
  );
}
