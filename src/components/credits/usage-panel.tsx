import { Coins } from "@/components/icons";
import Link from "@/components/ui/link";
import { ACTION_KEYS, ACTIONS, creditBalance, creditChoice, creditHistory, creditPriceList, creditUse, isAction, type Action } from "@/lib/credits";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { entitlement, FEATURES } from "@/lib/plans";

import { shopText, termText } from "@/lib/i18n/shop";
import { myCourseAccess, myPurchases } from "@/lib/purchases";

import { CreditHistory } from "./credit-history";
import { GetCredits } from "./get-credits";
import { PurchaseList } from "./purchase-list";
import { SpendSettings } from "./spend-settings";

const DAY = 86_400_000;
const CAN: Action[] = ["tutor", "pdf", "writing", "summary", "quiz5", "coach"];

/** Account → Usage: what is left and until when, what it can do, where it went, and the whole history. */
export async function UsagePanel({ userId, lang }: { userId: string; lang: Locale }) {
  const T = creditText(lang);
  const n = (v: number) => formatNumber(v, lang);
  const [b, prices, use, first, quiz, bought, access, choice] = await Promise.all([creditBalance(userId), creditPriceList(), creditUse(userId), creditHistory(userId), entitlement(userId, "exam.custom"), myPurchases(userId), myCourseAccess(userId), creditChoice(userId)]);
  const S = shopText(lang);
  // The last 30 Dhaka days, empty ones too.
  const now = new Date().getTime();
  const days = Array.from({ length: 30 }, (_, i) => new Date(now + 6 * 3_600_000 - (29 - i) * DAY).toISOString().slice(0, 10)).map((day) => ({ day, n: Math.max(0, use.days.find((d) => d.day === day)?.n ?? 0) }));
  const top = Math.max(1, ...days.map((d) => d.n));
  const spent = use.actions.reduce((s, a) => s + a.n, 0);
  const card = "rounded-3xl bg-card p-5 shadow-soft sm:p-6";

  return (
    <div className="flex flex-col gap-5" data-usage-panel>
      <section className={card}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Coins className="size-4" /> {T.title}
            </p>
            <p className="mt-1 text-5xl font-bold leading-none tabular-nums" data-credit-total={b.total}>
              {n(b.total)}
            </p>
          </div>
          <GetCredits lang={lang} className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background">
            {T.get}
          </GetCredits>
        </div>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-muted/60 p-4">
            <dt className="text-sm text-muted-foreground">{T.fromPlan}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">
              {n(b.plan)} <span className="text-sm font-normal text-muted-foreground">{(b.renewsAt || !b.paid ? T.ofMonth : T.ofTrial).replace("{n}", n(b.planAmount))}</span>
            </dd>
            <dd className="mt-1 text-xs text-muted-foreground">{b.renewsAt ? T.renews.replace("{d}", formatDate(b.renewsAt, lang)) : T.trialOnce}</dd>
          </div>
          <div className="rounded-2xl bg-muted/60 p-4">
            <dt className="text-sm text-muted-foreground">{T.fromBought}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">{n(b.bought)}</dd>
            <dd className="mt-1 text-xs text-muted-foreground">{b.boughtUntil ? T.boughtUntil.replace("{d}", formatDate(b.boughtUntil, lang)) : b.bought ? "" : T.noneBought}</dd>
          </div>
        </dl>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">{T.canDo}</h2>
        <ul className="mt-3 grid gap-x-8 text-sm sm:grid-cols-2">
          {CAN.map((k) => (
            <li key={k} className="flex items-baseline justify-between gap-3 border-b border-border py-2.5">
              <span>
                {ACTIONS[k][lang]} <span className="text-xs text-muted-foreground">({T.costShort.replace("{n}", n(prices[k]))})</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{T.about.replace("{n}", n(Math.floor(b.total / prices[k])))}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm">
          <span className="font-semibold">{T.free}:</span> <span className="text-muted-foreground">{T.freeList}</span>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{T.rule}</p>
      </section>

      <SpendSettings lang={lang} first={choice ?? { upTo: 0, times: 0, today: false, perDay: null, perMonth: null }} />

      <section className={card}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">{T.used30}</h2>
          <p className="font-semibold tabular-nums">{T.costShort.replace("{n}", n(spent))}</p>
        </div>
        {spent === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{T.noUse}</p>
        ) : (
          <>
            <div className="mt-4 flex h-24 items-end gap-0.5 border-b border-border" role="img" aria-label={`${T.used30}: ${T.costShort.replace("{n}", n(spent))}`}>
              {days.map((d) => (
                <span key={d.day} title={T.day.replace("{d}", formatDate(d.day, lang)).replace("{n}", n(d.n))} className="flex h-full flex-1 items-end">
                  <span className="w-full rounded-t-[3px] bg-foreground" style={{ height: d.n ? `${Math.max(4, (d.n / top) * 100)}%` : 0 }} />
                </span>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>{formatDate(days[0].day, lang)}</span>
              <span>{formatDate(days[29].day, lang)}</span>
            </div>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm">
              {ACTION_KEYS.flatMap((k) => use.actions.filter((a) => a.action === k && isAction(k)).map((a) => ({ k, n: a.n })))
                .sort((a, b) => b.n - a.n)
                .map((a) => (
                  <li key={a.k} className="flex items-baseline justify-between gap-3">
                    <span>{ACTIONS[a.k][lang]}</span>
                    <span className="shrink-0 font-semibold tabular-nums">{n(a.n)}</span>
                  </li>
                ))}
            </ul>
          </>
        )}
        <div className="mt-5 border-t border-border pt-4 text-sm">
          <p className="font-semibold">{T.other}</p>
          <p className="mt-1.5 flex items-baseline justify-between gap-3">
            <span>{FEATURES["exam.custom"][lang]}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {quiz.limit === null ? T.todayOpen.replace("{used}", n(quiz.used)) : T.today.replace("{used}", n(quiz.used)).replace("{limit}", n(quiz.limit))}
            </span>
          </p>
        </div>
      </section>

      {access.length > 0 && (
        <section className={card} data-my-courses>
          <h2 className="text-lg font-semibold">{S.myCourses}</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {access.map((c) => (
              <li key={c.slug} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                <Link href={`/${lang}/courses/${c.slug}`} className="font-medium underline-offset-2 hover:underline">
                  {c.title}
                </Link>
                <span className="text-muted-foreground">{termText({ days: null, until: c.endsAt?.toISOString() ?? null }, lang)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {bought.length > 0 && (
        <PurchaseList
          lang={lang}
          rows={bought.map((p) => ({ id: p.id, status: p.status, total: p.totalBdt, at: p.createdAt.toISOString(), reason: p.status === "rejected" ? p.reason : null, items: p.items.map((i) => ({ name: lang === "bn" ? i.nameBn : i.nameEn, qty: i.kind === "pack" ? i.qty : 1 })) }))}
        />
      )}

      <CreditHistory first={first} lang={lang} />
    </div>
  );
}
