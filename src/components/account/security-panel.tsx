"use client";

import { useConfirm } from "@/components/ui/confirm";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { Download, Laptop, LogOut, Pencil, ShieldCheck, Smartphone, Trash2, UserRound, Users } from "@/components/icons";
import Link from "@/components/ui/link";
import { useActionState, useState, useTransition } from "react";

import { deleteMyAccount, saveGuardian, signOutDevice, signOutEverywhereElse } from "@/app/actions/account";
import { fieldClass, PasswordInput } from "@/components/auth/auth-form";
import type { Device } from "@/lib/account/security";
import { formatDate, timeAgo, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

type T = Dict["account"]["security"];
type Reason = keyof T["reasons"];

const box = "scroll-mt-24 rounded-3xl bg-card p-5 shadow-soft sm:p-6";
/** Devices shown before "show all": this one and the most recent others. */
const SHOWN = 4;

export function SecurityPanel({
  t,
  locale,
  devices: initial,
  guardianEmail,
  student,
  staff,
  hasPassword,
  about,
  only,
}: {
  /** Show just these parts (the settings page puts each in its own tab). */
  only?: ("about" | "devices" | "guardian" | "data")[];
  t: T;
  locale: Locale;
  devices: Device[];
  guardianEmail: string;
  student: boolean;
  staff: boolean;
  hasPassword: boolean;
  about: { type: string | null; /** Class, group and subjects, in words. */ studies: string[]; editHref: string };
}) {
  const show = (k: "about" | "devices" | "guardian" | "data") => !only || only.includes(k);
  const now = useNow();
  const [confirm, dialog] = useConfirm(locale);
  const D = DELETE_UI[locale];
  const [devices, setDevices] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const others = devices.filter((d) => !d.current);
  const [all, setAll] = useState(false);
  const shown = all ? devices : [...devices.filter((d) => d.current), ...others].slice(0, SHOWN);

  return (
    <div id="security" className="flex scroll-mt-24 flex-col gap-5">
      {show("about") && (
      <section id="about" className={box}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-brand-deep">
            <span className="tint-violet grid size-9 shrink-0 place-items-center rounded-xl"><UserRound className="size-[18px]" /></span> {t.interestsTitle}
          </h2>
          <Link href={about.editHref} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-semibold">
            <Pencil className="size-3.5" /> {t.interestsEdit}
          </Link>
        </div>
        <p className="mt-3 text-sm">{about.type ?? <span className="text-muted-foreground">{t.notSet}</span>}</p>
        {about.studies.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {about.studies.map((i) => (
              <span key={i} className="rounded-full bg-secondary px-3 py-1 text-sm font-medium text-primary">
                {i}
              </span>
            ))}
          </div>
        )}
      </section>
      )}

      {show("devices") && (
      <section id="devices" className={box}>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-brand-deep">
          <span className="tint-green grid size-9 shrink-0 place-items-center rounded-xl"><ShieldCheck className="size-[18px]" /></span> {t.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.text}</p>
        <ul className="mt-4 flex flex-col divide-y divide-border">
          {shown.map((d) => {
            const Ico = /Android|iPhone/.test(d.device) ? Smartphone : Laptop;
            return (
              <li key={d.id} className="flex items-center gap-3 py-3">
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", d.current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                  <Ico className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 font-semibold">
                    {d.browser} · {d.device}
                    {d.current && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-primary">{t.thisDevice}</span>}
                  </p>
                  <p className="text-xs text-muted-foreground" suppressHydrationWarning>
                    {t.lastActive}: {now ? timeAgo(new Date(d.lastActive), locale, now) : formatDate(new Date(d.lastActive), locale)} · {t.since}: {formatDate(new Date(d.createdAt), locale)}
                  </p>
                </div>
                {!d.current && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={async () => {
                      if (!(await confirm({ title: D.signOutTitle, text: D.signOutText, confirmLabel: D.signOutYes, icon: <LogOut className="size-5" /> }))) return;
                      start(async () => {
                        const r = await signOutDevice(d.id);
                        if (r?.ok) setDevices((list) => list.filter((x) => x.id !== d.id));
                      });
                    }}
                    className="shrink-0 rounded-full border border-border px-3 py-1.5 text-sm font-semibold hover:text-danger"
                  >
                    {t.signOut}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {/* "Show more" on the left, "log out everywhere else" on the right. */}
        <div className="mt-3 flex flex-nowrap items-center justify-between gap-2">
        {devices.length > shown.length ? (
          <button type="button" data-more-devices onClick={() => setAll(true)} className="relative inline-flex h-10 shrink-0 items-center rounded-full bg-muted px-4 text-sm font-semibold hover:bg-foreground/10">
            {t.moreShort}
            {/* How many more, as a small floating badge. */}
            <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[11px] font-bold leading-none text-background">
              {(devices.length - shown.length).toLocaleString(locale === "bn" ? "bn-BD" : "en-US")}
            </span>
          </button>
        ) : (
          <span />
        )}
        {others.length > 0 ? (
          <button
            type="button"
            disabled={pending}
            onClick={async () => {
              if (!(await confirm({ title: D.signOutOthersTitle, text: D.signOutText, confirmLabel: D.signOutYes, icon: <LogOut className="size-5" /> }))) return;
              start(async () => {
                const r = await signOutEverywhereElse();
                if (r?.ok) {
                  setDevices((list) => list.filter((x) => x.current));
                  setMsg(t.signedOutOthers.replace("{n}", (r.count ?? 0).toLocaleString(locale === "bn" ? "bn-BD" : "en-US")));
                }
              });
            }}
            className="ml-auto inline-flex h-10 min-w-0 items-center gap-2 rounded-full bg-danger-soft px-4 text-sm font-semibold text-danger hover:brightness-95"
          >
            <LogOut className="size-4 shrink-0" /> <span className="truncate">{t.signOutAll}</span>
          </button>
        ) : (
          <p className="text-sm text-muted-foreground">{msg ?? t.noOthers}</p>
        )}
        </div>
      </section>

      )}

      {show("guardian") && student && <GuardianForm t={t} initial={guardianEmail} />}

      {show("data") && (
      <section id="data" className={box}>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-brand-deep">
          <span className="tint-teal grid size-9 shrink-0 place-items-center rounded-xl"><Download className="size-[18px]" /></span> {t.dataTitle}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.dataText}</p>
        <a href="/api/account/export" download className="mt-4 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-semibold">
          <Download className="size-4" /> {t.download}
        </a>
      </section>

      )}

      {show("data") && !staff && <DeleteAccount t={t} locale={locale} hasPassword={hasPassword} />}
      {dialog}
    </div>
  );
}

function GuardianForm({ t, initial }: { t: T; initial: string }) {
  const [state, action, pending] = useActionState(saveGuardian, null);
  return (
    <form id="guardian" action={action} className={box}>
      <h2 className="flex items-center gap-2 text-lg font-semibold text-brand-deep">
        <span className="tint-blue grid size-9 shrink-0 place-items-center rounded-xl"><Users className="size-[18px]" /></span> {t.guardianTitle}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.guardianText}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input name="guardianEmail" type="email" defaultValue={initial} autoComplete="off" className={fieldClass} placeholder="parent@example.com" />
        <button type="submit" disabled={pending} className="shrink-0 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">
          {t.guardianSave}
        </button>
      </div>
      {state?.fieldErrors?.guardianEmail && <p className="mt-2 text-sm text-danger">{state.fieldErrors.guardianEmail}</p>}
      {state?.ok && <p className="mt-2 text-sm text-success">✓</p>}
    </form>
  );
}

function DeleteAccount({ t, locale, hasPassword }: { t: T; locale: Locale; hasPassword: boolean }) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <section className={cn(box, "border-danger/30")}>
      <h2 className="flex items-center gap-2 text-lg font-semibold text-danger">
        <Trash2 className="size-5" /> {t.deleteTitle}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.deleteText}</p>

      {step === 0 && (
        <button type="button" onClick={() => setStep(1)} className="mt-4 rounded-full border border-danger/40 px-4 py-2.5 text-sm font-semibold text-danger hover:bg-danger-soft">
          {t.deleteStart}
        </button>
      )}

      {step === 1 && (
        <div className="mt-4 flex flex-col gap-2">
          <p className="font-semibold">{t.deleteWhy}</p>
          {(Object.keys(t.reasons) as Reason[]).map((r) => (
            <label key={r} className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 text-sm", reason === r ? "border-danger bg-danger-soft" : "border-border")}>
              <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[var(--danger)]" />
              {t.reasons[r]}
            </label>
          ))}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder={t.deleteNote} className={cn(fieldClass, "mt-1")} />
          <button type="button" disabled={!reason} onClick={() => setStep(2)} className="mt-1 self-start rounded-full bg-danger px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {t.continue}
          </button>
        </div>
      )}

      {step === 2 && reason && (
        <form
          method="post"
          className="mt-4 flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setError(null);
            const r: { ok?: boolean; error?: string } | null = await deleteMyAccount({ reason, note, password: String(f.get("password") ?? ""), confirmEmail: String(f.get("confirmEmail") ?? "") }).catch(() => ({ error: "x" }));
            // A full load: the session is gone and every cached account bit must reset.
            if (r?.ok) return window.location.replace(`/${locale}`);
            setBusy(false);
            const key = (r?.error ?? "") as keyof T["errors"];
            setError(t.errors[key] ?? "…");
          }}
        >
          {hasPassword ? (
            <PasswordInput name="password" label={t.deletePassword} autoComplete="current-password" />
          ) : (
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t.deleteEmail}
              <input name="confirmEmail" type="email" required autoComplete="off" className={fieldClass} />
            </label>
          )}
          {error && <p className="rounded-2xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className="self-start rounded-full bg-danger px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "…" : t.deleteConfirm}
          </button>
        </form>
      )}
    </section>
  );
}
