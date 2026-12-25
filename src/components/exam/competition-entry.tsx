"use client";

import { Building2, Check, GraduationCap, KeyRound, Loader2, Lock, Pencil, Phone, Trophy, User } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import Link from "@/components/ui/link";

export type EntryLabels = {
  title: string;
  text: string;
  fullName: string;
  fullNameHint: string;
  phone: string;
  phoneHint: string;
  institution: string;
  grade: string;
  optional: string;
  register: string;
  save: string;
  edit: string;
  cancel: string;
  registered: string;
  closed: string;
  loginToRegister: string;
  code: string;
  codeHint: string;
  errors: Record<string, string>;
};

type Entry = { fullName: string; phone: string; institution: string; grade: string | null };

/** Register for a competition, see the details, and correct them before starting. */
export function CompetitionEntry({
  examId,
  entry,
  open,
  canEdit,
  loginHref,
  labels: L,
  needsCode = false,
  initialCode = "",
}: {
  examId: string;
  entry: Entry | null;
  open: boolean;
  canEdit: boolean;
  loginHref: string | null;
  labels: EntryLabels;
  /** Institution quiz: a new registration needs the class's join code. */
  needsCode?: boolean;
  initialCode?: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Entry>(entry ?? { fullName: "", phone: "", institution: "", grade: "" });
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState(initialCode);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/exams/${examId}/register`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(needsCode && !entry ? { ...form, code } : form) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(L.errors[data.error as string] ?? L.errors.busy);
      return;
    }
    toast(L.registered, 2400);
    setEditing(false);
    router.refresh();
  }

  const head = (
    <div>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Trophy className="size-5" /> {L.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{L.text}</p>
    </div>
  );

  if (entry && !editing) {
    return (
      <div className="flex flex-col gap-4">
        {head}
        <div className="rounded-2xl bg-muted/60 p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-success">
            <Check className="size-4" /> {L.registered}
          </p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <Fact icon={<User className="size-4" />} label={L.fullName} value={entry.fullName} />
            <Fact icon={<Phone className="size-4" />} label={L.phone} value={entry.phone} />
            <Fact icon={<Building2 className="size-4" />} label={L.institution} value={entry.institution} />
            {entry.grade && <Fact icon={<GraduationCap className="size-4" />} label={L.grade} value={entry.grade} />}
          </dl>
          {canEdit && open && (
            <button type="button" onClick={() => setEditing(true)} className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold">
              <Pencil className="size-3.5" /> {L.edit}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="flex flex-col gap-4">
        {head}
        <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">{L.closed}</p>
      </div>
    );
  }

  if (loginHref) {
    return (
      <div className="flex flex-col gap-4">
        {head}
        <Link href={loginHref} className="inline-flex self-start rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          {L.loginToRegister}
        </Link>
      </div>
    );
  }

  const field = "h-11 w-full rounded-xl border border-border bg-card px-3 text-[0.95rem] outline-none focus:border-foreground";
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {head}
      <div className="grid gap-3 sm:grid-cols-2">
        {needsCode && !entry && (
          <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
            <span className="flex items-center gap-1.5">
              <KeyRound className="size-4" /> {L.code}
            </span>
            <input
              required
              name="code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={20}
              placeholder="ABC234"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={`${field} font-mono text-lg font-bold tracking-[0.25em] uppercase`}
            />
            <span className="text-xs font-normal text-muted-foreground">{L.codeHint}</span>
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
          {L.fullName}
          <input required minLength={2} maxLength={80} autoComplete="name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={field} />
          <span className="text-xs font-normal text-muted-foreground">{L.fullNameHint}</span>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {L.phone}
          <input required type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="01XXXXXXXXX" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={field} />
          <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
            <Lock className="size-3" /> {L.phoneHint}
          </span>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          <span>
            {L.grade} <span className="font-normal text-muted-foreground">({L.optional})</span>
          </span>
          <input maxLength={40} value={form.grade ?? ""} onChange={(e) => setForm({ ...form, grade: e.target.value })} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
          {L.institution}
          <input required minLength={2} maxLength={120} autoComplete="organization" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} className={field} />
        </label>
      </div>
      {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-50">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {entry ? L.save : L.register}
        </button>
        {entry && (
          <button type="button" onClick={() => setEditing(false)} className="inline-flex h-11 items-center rounded-full border border-border px-5 font-semibold">
            {L.cancel}
          </button>
        )}
      </div>
    </form>
  );
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="break-words font-semibold">{value}</dd>
      </div>
    </div>
  );
}
