"use client";

import { useEffect, useState } from "react";

import { chooseQuoteHour } from "@/app/actions/quotes";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { Bell } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import { QUOTE_HOURS } from "@/lib/quotes/days";
import { cn, href } from "@/lib/utils";

import type { QuoteLabels } from "./quote-item";

/** Off until the reader picks an hour. The quote then comes to the bell (and as a push where that is on). */
export function DailyHour({ locale, labels: L }: { locale: Locale; labels: QuoteLabels }) {
  const { user, status } = useAccount();
  const uid = user?.id;
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    fetch("/api/quotes/daily", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ hour: number | null }>) : null))
      .then((d) => alive && d && setHour(d.hour))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [uid]);
  async function pick(h: number | null) {
    if (status === "ready" && !user) return openLogin(href(locale, "/login"));
    const was = hour;
    setHour(h);
    const r = await chooseQuoteHour(h).catch(() => ({ error: "network" }));
    if ("error" in r) {
      setHour(was);
      return toast(L.sets.failed);
    }
    toast(h === null ? L.day.off : L.day.on);
  }
  const name = (h: number) => L.day.hours[String(h) as keyof typeof L.day.hours];
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5" data-daily-hour>
      <h2 className="flex items-center gap-2 font-semibold">
        <Bell className="size-5 text-muted-foreground" aria-hidden /> {L.day.ask}
      </h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{L.day.askText}</p>
      <div role="group" aria-label={L.day.ask} className="mt-3 flex flex-wrap gap-1.5 min-[400px]:gap-2 sm:gap-1.5">
        {[null, ...QUOTE_HOURS].map((h) => (
          <button key={h ?? "off"} type="button" aria-pressed={hour === h} onClick={() => void pick(h)} className={cn("h-11 rounded-full px-4 text-sm sm:h-10 sm:px-3 font-semibold transition", hour === h ? "bg-foreground text-background" : "bg-foreground/[0.05] hover:bg-foreground/10")}>
            {h === null ? L.day.never : name(h)}
          </button>
        ))}
      </div>
    </section>
  );
}
