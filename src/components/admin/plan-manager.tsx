"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { cancelSubscription, grantCredits, grantPlan } from "@/app/actions/plans";
import { btnGhost, btnPrimary, input } from "@/components/admin/ui";
import { FEATURES, FEATURE_KEYS } from "@/lib/plans/features";

type Usage = { feature: string; limit: number | null; used: number; credits: number; remaining: number | null };
type Sub = { id: string; plan: string; status: string; source: string; startsAt: string; endsAt: string | null; note: string | null; running: boolean };

/** Admin user page: the user's plan, usage this period, and granting a plan or credits by hand. */
export function PlanManager({
  userId,
  plans,
  current,
  usage,
  subs,
  credits,
}: {
  userId: string;
  plans: { id: string; name: string; active: boolean }[];
  current: string;
  usage: Usage[];
  subs: Sub[];
  /** AI credits left, in all and of the plan's. */
  credits: { total: number; plan: number; planAmount: number; bought: number };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok?: boolean; error?: string } | null>, done: string) =>
    start(async () => {
      const r: { ok?: boolean; error?: string } | null = await fn().catch(() => ({ error: "failed" }));
      setMsg(r?.ok ? done : `Failed: ${r?.error ?? "error"}`);
      if (r?.ok) router.refresh();
    });
  const per = { day: "today", month: "this month", total: "in total" };

  return (
    <div className="flex flex-col gap-4 text-sm">
      <p>
        Current plan: <b>{current}</b>
      </p>
      <p>
        AI credits left: <b>{credits.total}</b> ({credits.plan} of {credits.planAmount} from the plan, {credits.bought} bought or gifted)
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {usage
          .filter((u) => FEATURES[u.feature as keyof typeof FEATURES]?.live || u.credits > 0)
          .map((u) => {
            const f = FEATURES[u.feature as keyof typeof FEATURES];
            const pct = u.limit ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 0;
            return (
              <li key={u.feature} className="rounded-2xl bg-muted p-3">
                <p className="font-medium">{f?.en ?? u.feature}</p>
                <p className="text-xs text-muted-foreground">
                  {u.used} used {f ? per[f.period] : ""} of {u.limit === null ? "unlimited" : u.limit === 0 ? "none" : u.limit}
                  {u.credits ? ` · ${u.credits} credits` : ""}
                </p>
                {u.limit ? (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                    <div className="h-full rounded-full bg-foreground" style={{ width: `${pct}%` }} />
                  </div>
                ) : null}
              </li>
            );
          })}
      </ul>

      <form
        className="grid gap-2 rounded-2xl border border-border p-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(
            () =>
              grantPlan({
                userId,
                planId: String(f.get("planId")),
                source: f.get("source") as "admin",
                days: Number(f.get("days") || 0),
                note: String(f.get("note") ?? ""),
              }),
            "Plan given.",
          );
        }}
      >
        <p className="font-semibold sm:col-span-2">Give a plan</p>
        <select name="planId" required className={input}>
          {plans.map((p) => (
            <option key={p.id} value={p.id} disabled={!p.active}>
              {p.name}
              {p.active ? "" : " (inactive)"}
            </option>
          ))}
        </select>
        <select name="source" className={input} defaultValue="admin">
          <option value="admin">Granted by admin</option>
          <option value="scholarship">Scholarship</option>
          <option value="trial">Trial</option>
        </select>
        <input name="days" type="number" min={0} placeholder="Days (empty = no end)" className={input} />
        <input name="note" placeholder="Note (optional)" className={input} />
        <button disabled={pending} className={`${btnPrimary} sm:col-span-2`}>
          Give plan
        </button>
      </form>

      <form
        className="grid gap-2 rounded-2xl border border-border p-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(
            () => grantCredits({ userId, feature: String(f.get("feature")), amount: Number(f.get("amount")), days: Number(f.get("days") || 0), note: String(f.get("note") ?? "") }),
            "Credits added.",
          );
        }}
      >
        <p className="font-semibold sm:col-span-2">Add credits</p>
        <select name="feature" className={input}>
          <option value="ai">AI credits</option>
          {FEATURE_KEYS.map((k) => (
            <option key={k} value={k}>
              {FEATURES[k].en}
              {FEATURES[k].live ? "" : " (later)"}
            </option>
          ))}
        </select>
        <input name="amount" type="number" min={1} required placeholder="How many" className={input} />
        <input name="days" type="number" min={0} placeholder="Expires in days (empty = never)" className={input} />
        <input name="note" placeholder="Note (optional)" className={input} />
        <button disabled={pending} className={`${btnGhost} sm:col-span-2`}>
          Add credits
        </button>
      </form>
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}

      {subs.length > 0 && (
        <div>
          <p className="mb-2 font-semibold">History</p>
          <ul className="flex flex-col gap-1.5">
            {subs.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2 text-xs">
                <span className="min-w-0">
                  <b>{s.plan}</b> · {s.source} · {s.running ? "running" : s.status} · {s.startsAt.slice(0, 10)} → {s.endsAt ? s.endsAt.slice(0, 10) : "no end"}
                  {s.note ? ` · ${s.note}` : ""}
                </span>
                {s.running && (
                  <button type="button" disabled={pending} onClick={() => run(() => cancelSubscription(s.id), "Plan ended.")} className="shrink-0 font-semibold text-danger">
                    End now
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
