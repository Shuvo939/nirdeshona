"use client";

import { useActionState } from "react";
import { Bell, Check, Mail } from "@/components/icons";

import { saveNotifyPrefs } from "@/app/actions/notify-prefs";
import type { Prefs } from "@/lib/notifications/prefs";

type Labels = {
  kindsTitle: string;
  app: string;
  email: string;
  kinds: Record<string, readonly [string, string] | string[]>;
  digestTitle: string;
  digestText: string;
  digest: Record<string, string>;
  remindTitle: string;
  remindText: string;
  remind: Record<string, string>;
  emailOff: string;
  emailOffText: string;
  save: string;
  saved: string;
};

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6";

export function NotifyPrefsForm({ prefs, labels }: { prefs: Prefs; labels: Labels }) {
  const [state, action, pending] = useActionState(saveNotifyPrefs, null);
  return (
    <form action={action} className="space-y-5">
      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{labels.kindsTitle}</h2>
          <div className="flex gap-4 text-xs font-semibold text-muted-foreground">
            <span className="flex w-12 flex-col items-center gap-1"><Bell className="size-4" aria-hidden />{labels.app}</span>
            <span className="flex w-12 flex-col items-center gap-1"><Mail className="size-4" aria-hidden />{labels.email}</span>
          </div>
        </div>
        <ul className="mt-3 divide-y divide-border">
          {Object.entries(prefs.channels).map(([k, c]) => (
            <li key={k} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold">{labels.kinds[k]?.[0] ?? k}</p>
                <p className="text-sm text-muted-foreground">{labels.kinds[k]?.[1]}</p>
              </div>
              <div className="flex shrink-0 gap-4">
                <label className="flex w-12 justify-center">
                  <span className="sr-only">{`${labels.kinds[k]?.[0]} — ${labels.app}`}</span>
                  <input type="checkbox" name={`${k}.app`} defaultChecked={c.app} className="size-5 accent-foreground" />
                </label>
                {k === "message" ? (
                  // Messages never e-mail (push + the bell instead).
                  <span className="flex w-12 justify-center text-muted-foreground" aria-hidden>—</span>
                ) : (
                  <label className="flex w-12 justify-center">
                    <span className="sr-only">{`${labels.kinds[k]?.[0]} — ${labels.email}`}</span>
                    <input type="checkbox" name={`${k}.email`} defaultChecked={c.email} className="size-5 accent-foreground" />
                  </label>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{labels.digestTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{labels.digestText}</p>
        <Choice name="digest" value={prefs.digest} options={labels.digest} />
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{labels.remindTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{labels.remindText}</p>
        <Choice name="reminders" value={prefs.reminders} options={labels.remind} />
      </section>

      <section className={card}>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="emailOff" defaultChecked={prefs.emailOff} className="mt-1 size-5 shrink-0 accent-foreground" />
          <span>
            <span className="block font-semibold">{labels.emailOff}</span>
            <span className="block text-sm text-muted-foreground">{labels.emailOffText}</span>
          </span>
        </label>
      </section>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-full bg-foreground px-6 py-2.5 font-semibold text-background transition hover:opacity-90 disabled:opacity-60">
          {labels.save}
        </button>
        {state?.ok && !pending && (
          <span role="status" className="flex items-center gap-1 text-sm font-semibold text-muted-foreground">
            <Check className="size-4" aria-hidden />
            {labels.saved}
          </span>
        )}
      </div>
    </form>
  );
}

function Choice({ name, value, options }: { name: string; value: string; options: Record<string, string> }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {Object.entries(options).map(([v, label]) => (
        <label key={v} className="cursor-pointer">
          <input type="radio" name={name} value={v} defaultChecked={value === v} className="peer sr-only" />
          <span className="block rounded-full border border-border px-4 py-2 text-sm font-semibold transition peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-foreground/40">
            {label}
          </span>
        </label>
      ))}
    </div>
  );
}
