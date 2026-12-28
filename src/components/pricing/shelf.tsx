"use client";

import { useState } from "react";

import { usePrefs } from "@/components/account/prefs-provider";
import { BookOpenText, Check, Coins, Crown } from "@/components/icons";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { shopText, termText } from "@/lib/i18n/shop";
import { audienceOf, type Audience } from "@/lib/purchases/audience";
import { cn } from "@/lib/utils";

import { BuyButton } from "./checkout";
import { BuyLabel, useMyPlan } from "./my-plan";

type Term = { days: number | null; until: string | null };
export type ShelfPackage = Term & { id: string; audience: Audience; name: string; text: string | null; price: number; apart: number | null; courses: { slug: string; title: string }[]; proDays: number; credits: number; featured: boolean };
export type ShelfCourse = Term & { id: string; audience: Audience; slug: string; title: string; text: string | null; price: number; was: number | null };

/**
 * Packages and single courses, for the reader's own class first. The page is the same for everyone
 * (cached), so the class comes from the browser's copy of their setup; anyone can look at another one.
 */
export function Shelf({ lang, packages, courses }: { lang: Locale; packages: ShelfPackage[]; courses: ShelfCourse[] }) {
  const T = shopText(lang);
  const { level } = usePrefs();
  // Theirs for good: opened, not sold again. One with an end can be made longer.
  const owned = useMyPlan()?.courses.filter((c) => !c.endsAt).map((c) => c.slug) ?? [];
  const [picked, setPicked] = useState<Audience | null>(null);
  const n = (v: number) => formatNumber(v, lang);
  const have = (["ssc", "hsc", "admission", "job"] as const).filter((a) => [...packages, ...courses].some((x) => x.audience === a));
  const mine = audienceOf(level);
  const now: Audience = picked ?? (mine && have.some((a) => a === mine) ? mine : "all");
  // "all" shows everything; a class shows its own and what is for everyone.
  const shown = <X extends { audience: Audience }>(list: X[]) => (now === "all" ? list : [...list.filter((x) => x.audience === now), ...list.filter((x) => x.audience === "all")]);
  const packs = shown(packages);
  const single = shown(courses);
  if (!packages.length && !courses.length) return null;
  const buy = "inline-flex h-11 items-center justify-center rounded-full px-6 text-[15px] font-semibold transition";
  return (
    <div className="flex flex-col gap-10" data-shelf={now}>
      {have.length > 1 && (
        <div role="group" aria-label={T.forWhom} className="no-scrollbar -mx-4 -mb-5 flex gap-2 overflow-x-auto px-4">
          {(["all", ...have] as Audience[]).map((a) => (
            <button key={a} type="button" aria-pressed={now === a} onClick={() => setPicked(a)} className={cn("h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition", now === a ? "bg-foreground text-background" : "bg-card shadow-soft hover:bg-muted")}>
              {a === "all" ? T.everyone : T.audience[a]}
            </button>
          ))}
        </div>
      )}
      {packs.length > 0 && (
        <section id="packages" className="scroll-mt-24">
          <h2 className="text-xl font-bold">{T.packagesTitle}</h2>
          <p className="mt-1 max-w-3xl text-[15px] text-muted-foreground">{T.packagesText}</p>
          <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {packs.map((p) => (
              <li key={p.id} className="flex flex-col rounded-3xl bg-card p-6 shadow-soft" data-package={p.id}>
                <p className="text-sm font-semibold text-muted-foreground">{p.audience === "all" ? T.everyone : T.audience[p.audience]}</p>
                <h3 className="mt-0.5 font-sans text-xl font-bold">{p.name}</h3>
                {p.text && <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>}
                <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-4xl font-bold tracking-tight tabular-nums">৳{n(p.price)}</span>
                  {p.courses.length > 0 && <span className="text-sm text-muted-foreground">{termText(p, lang)}</span>}
                </p>
                {p.apart && p.apart > p.price && (
                  <p className="mt-1 text-sm">
                    <span className="text-muted-foreground">{T.apart.replace("{p}", n(p.apart))}</span> <b className="text-success">{T.saves.replace("{p}", n(p.apart - p.price))}</b>
                  </p>
                )}
                <ul className="mt-4 flex flex-1 flex-col gap-2 text-[15px]">
                  {p.courses.map((c) => (
                    <li key={c.slug} className="flex items-start gap-2.5">
                      <BookOpenText className="mt-1 size-4 shrink-0" />
                      <Link href={`/${lang}/courses/${c.slug}`} className="underline-offset-2 hover:underline">
                        {c.title}
                      </Link>
                    </li>
                  ))}
                  {p.proDays > 0 && (
                    <li className="flex items-start gap-2.5">
                      <Crown className="mt-1 size-4 shrink-0" /> {p.proDays === 30 ? T.proMonth : p.proDays % 30 === 0 ? T.proMonths.replace("{n}", n(p.proDays / 30)) : T.proDays.replace("{n}", n(p.proDays))}
                    </li>
                  )}
                  {p.credits > 0 && (
                    <li className="flex items-start gap-2.5">
                      <Coins className="mt-1 size-4 shrink-0" /> {T.extraCredits.replace("{n}", n(p.credits))}
                    </li>
                  )}
                </ul>
                <BuyButton start={{ packageId: p.id }} className={cn(buy, "mt-5 w-full bg-foreground text-background hover:opacity-90")}>
                  {T.buy}
                </BuyButton>
              </li>
            ))}
          </ul>
        </section>
      )}
      {single.length > 0 && (
        <section id="courses" className="scroll-mt-24">
          <h2 className="text-xl font-bold">{T.coursesTitle}</h2>
          <p className="mt-1 max-w-3xl text-[15px] text-muted-foreground">{T.coursesText}</p>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {single.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl bg-card p-5 shadow-soft" data-course={c.slug}>
                <div className="min-w-0 flex-1 basis-52">
                  <h3 className="font-sans text-base font-semibold">
                    <Link href={`/${lang}/courses/${c.slug}`} className="underline-offset-2 hover:underline">
                      {c.title}
                    </Link>
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Check className="size-4 shrink-0" /> {termText(c, lang)}
                  </p>
                </div>
                <p className="text-2xl font-bold tabular-nums">
                  {c.was && c.was > c.price && <s className="mr-1.5 text-sm font-normal text-muted-foreground">৳{n(c.was)}</s>}৳{n(c.price)}
                </p>
                {owned.includes(c.slug) ? (
                  <Link href={`/${lang}/courses/${c.slug}`} className={cn(buy, "border border-border hover:bg-foreground/[0.05]")}>
                    {T.openCourse}
                  </Link>
                ) : (
                  <BuyButton start={{ courseId: c.id }} className={cn(buy, "border border-border hover:bg-foreground/[0.05]")}>
                    <BuyLabel course={c.slug} lang={lang} />
                  </BuyButton>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
