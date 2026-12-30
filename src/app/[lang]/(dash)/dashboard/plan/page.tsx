import type { Metadata } from "next";
import { ArrowRight, Check, Coins, Gem, Sparkles, X } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { creditBalance } from "@/lib/credits";
import { creditText } from "@/lib/i18n/credits";
import { getDict } from "@/lib/i18n/dict";
import { entitlements, FEATURES } from "@/lib/plans";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** My plan: the plan, until when, what it includes (on/off features such as ad-free), and a way to the Usage tab. */
export default async function MyPlanPage({ params }: PageProps<"/[lang]/dashboard/plan">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/plan`);
  const t = getDict(lang);
  const L = t.plan;
  const bn = lang === "bn";
  const n = (v: number) => formatNumber(v, lang);
  const C = creditText(lang);
  const [{ plan, sub, rows }, credits] = await Promise.all([entitlements(user.id), creditBalance(user.id)]);
  const name = plan ? (bn ? plan.nameBn : plan.nameEn) : L.free;
  const tag = sub ? (sub.source === "trial" ? L.trial : sub.source === "scholarship" ? L.scholarship : sub.source === "admin" ? L.granted : null) : null;
  const live = rows.filter((r) => FEATURES[r.feature].live || r.credits > 0);
  // "total" features are switches (ad-free): on when the plan gives any amount, or no limit at all.
  const flags = live.filter((r) => FEATURES[r.feature].period === "total");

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
                {sub?.endsAt ? L.until.replace("{d}", formatDate(sub.endsAt, lang)) : sub ? L.noEnd : !plan || plan.slug === "free" ? L.freeNow : ((bn ? plan?.descriptionBn : plan?.descriptionEn) ?? "")}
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

        {/* One account of what is used: the Usage tab. */}
        <Link href={`${href(lang, "/account")}?tab=usage`} className="flex items-center gap-4 rounded-3xl bg-card p-5 shadow-soft transition hover:bg-muted/40 sm:p-6" data-plan-credits>
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted">
            <Coins className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{C.title}</span>
            <span className="text-sm text-muted-foreground">
              {C.leftLong.replace("{n}", n(credits.total))}
              {credits.renewsAt && `, ${C.renews.replace("{d}", formatDate(credits.renewsAt, lang))}`}
            </span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-muted-foreground" />
        </Link>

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
