/*
 * Notification preferences (Step 9). Pure rules, shared by the settings page, notify() and the
 * digest job. A user without a notification_prefs row gets DEFAULTS.
 *
 * E-mail is kept lean on purpose: Resend's plan allows ~100 mails a day, so instant mail is only
 * on by default for things people wait for (results, messages); replies and site news reach them
 * in the in-app bell and the weekly digest.
 */

export const PREF_KINDS = ["comment_reply", "result_ready", "message", "system"] as const;
export type PrefKind = (typeof PREF_KINDS)[number];
export type Channel = "app" | "email";

export const DIGESTS = ["off", "daily", "weekly"] as const;
export type Digest = (typeof DIGESTS)[number];

/** Study reminder slot, Asia/Dhaka. The 3-hourly cron runs at 09:07, 15:07 and 21:07 Dhaka time. */
export const REMINDERS = ["off", "morning", "afternoon", "evening"] as const;
export type Reminder = (typeof REMINDERS)[number];
export const REMINDER_HOUR: Record<Exclude<Reminder, "off">, number> = { morning: 9, afternoon: 15, evening: 21 };

export const DEFAULT_CHANNELS: Record<PrefKind, Record<Channel, boolean>> = {
  comment_reply: { app: true, email: false },
  result_ready: { app: true, email: true },
  message: { app: true, email: true },
  system: { app: true, email: false },
};

export type PrefsRow = {
  channels: Record<string, { app?: boolean; email?: boolean }>;
  digest: string;
  reminders: string;
  emailOff: boolean;
};

export type Prefs = {
  channels: Record<PrefKind, Record<Channel, boolean>>;
  digest: Digest;
  reminders: Reminder;
  emailOff: boolean;
};

const isKind = (k: string): k is PrefKind => (PREF_KINDS as readonly string[]).includes(k);

/** Row (or none) → full preferences with defaults filled in. */
export function resolvePrefs(row: PrefsRow | null | undefined): Prefs {
  const channels = Object.fromEntries(
    PREF_KINDS.map((k) => {
      const o = row?.channels?.[k] ?? {};
      return [k, { app: o.app ?? DEFAULT_CHANNELS[k].app, email: o.email ?? DEFAULT_CHANNELS[k].email }];
    }),
  ) as Prefs["channels"];
  return {
    channels,
    digest: (DIGESTS as readonly string[]).includes(row?.digest ?? "") ? (row!.digest as Digest) : "weekly",
    reminders: (REMINDERS as readonly string[]).includes(row?.reminders ?? "") ? (row!.reminders as Reminder) : "off",
    emailOff: row?.emailOff ?? false,
  };
}

/** Does this kind go to this channel? Unknown kinds behave like "system". */
export function wants(prefs: Prefs, kind: string, channel: Channel): boolean {
  if (channel === "email" && prefs.emailOff) return false;
  if (kind === "quote") return channel === "app"; // asked for on the quotes pages
  if (kind === "reminder") return prefs.reminders !== "off"; // opted in: bell and e-mail
  return prefs.channels[isKind(kind) ? kind : "system"][channel];
}

/** Only what differs from the defaults is stored, so new defaults reach people who never changed them. */
export function diffChannels(channels: Prefs["channels"]): PrefsRow["channels"] {
  const out: PrefsRow["channels"] = {};
  for (const k of PREF_KINDS) {
    const d = DEFAULT_CHANNELS[k];
    const c = channels[k];
    const o: { app?: boolean; email?: boolean } = {};
    if (c.app !== d.app) o.app = c.app;
    if (c.email !== d.email) o.email = c.email;
    if (Object.keys(o).length) out[k] = o;
  }
  return out;
}

const DAY = 86_400_000;
const dhaka = (d: Date) => new Date(d.getTime() + 6 * 3_600_000);

/**
 * Is a digest due on this cron run? Daily and weekly digests go out on the 09:07 (Dhaka) run;
 * weekly ones only on Friday. `last` guards against a retried run sending twice.
 */
export function digestDue(digest: Digest, now: Date, last: Date | null): boolean {
  if (digest === "off") return false;
  const local = dhaka(now);
  if (local.getUTCHours() < 9 || local.getUTCHours() >= 12) return false;
  if (digest === "weekly" && local.getUTCDay() !== 5) return false;
  const gap = digest === "daily" ? DAY : 7 * DAY;
  return !last || now.getTime() - last.getTime() > gap - 6 * 3_600_000;
}

/** Is the study reminder due on this run (the 3-hour window that starts at the chosen hour)? */
export function reminderDue(reminder: Reminder, now: Date, last: Date | null): boolean {
  if (reminder === "off") return false;
  const h = dhaka(now).getUTCHours();
  const start = REMINDER_HOUR[reminder];
  if (h < start || h >= start + 3) return false;
  return !last || now.getTime() - last.getTime() > DAY - 6 * 3_600_000;
}
