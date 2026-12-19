"use client";

import { Camera, Copy, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, useTransition } from "react";

import { saveProfile, setAvatar } from "@/app/actions/account";
import type { ActionState } from "@/lib/auth/action";
import { fieldClass, PasswordInput } from "@/components/auth/auth-form";
import { authClient } from "@/lib/auth/client";
import type { Dict } from "@/lib/i18n/dict";
import { ImageEditor } from "@/components/ui/image-editor";
import { uploadFile } from "@/lib/upload-client";

import { UsernameField } from "./username-field";

type Profile = { bio: string; institution: string; levelSlug: string; district: string; phone: string };

export function AccountView(p: {
  t: Dict["account"];
  pt: Dict["profile"];
  authT: Dict["auth"];
  locale: string;
  user: { id: string; name: string; email: string; username: string | null };
  publicHref: string;
  origin: string;
  avatar: string | null;
  profile: Profile;
  levels: { value: string; label: string }[];
  hasPassword: boolean;
  editorLabels: Dict["imageEditor"];
}) {
  const { t } = p;
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  const [state, setState] = useState<ActionState>(null);
  const [saving, startSave] = useTransition();
  const [avatar, setAvatarUrl] = useState(p.avatar);
  const [avatarBusy, startAvatar] = useTransition();
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const levelLabel = p.levels.find((l) => l.value === p.profile.levelSlug)?.label;
  const [copied, setCopied] = useState(false);
  const checks = [!!avatar, !!p.user.username, !!p.profile.bio, !!p.profile.institution, !!p.profile.district];
  const complete = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarError(null);
    // Every new photo opens the editor first (crop, zoom, rotate, light, filters).
    setPicked(file);
  }

  const closeEditor = useCallback(() => setPicked(null), []);

  async function saveEdited(file: File) {
    try {
      const up = await uploadFile(file, "avatars", { maxSide: 512 });
      const r = await setAvatar(up.id);
      if (r?.error) throw new Error(r.error);
      setAvatarUrl(up.url);
      setPicked(null);
      router.refresh();
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "error");
      setPicked(null);
    }
  }

  const rows: [string, string][] = [
    [p.pt.username, p.user.username ? `@${p.user.username}` : ""],
    [t.bio, p.profile.bio],
    [t.institution, p.profile.institution],
    [t.level, levelLabel ?? ""],
    [t.district, p.profile.district],
    [t.phone, p.profile.phone],
  ];

  // Empty details aren't listed as "—": they become "add" chips that open the form.
  const filled = rows.filter(([, v]) => v);
  const missing = rows.filter(([, v]) => !v).map(([k]) => k);

  return (
    <div id="profile" className="flex scroll-mt-24 flex-col gap-5">
      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" className="size-24 rounded-full object-cover ring-4 ring-accent-soft" />
            ) : (
              <span className="grid size-24 place-items-center rounded-full bg-accent-soft text-3xl font-bold text-brand-deep">{p.user.name.charAt(0).toUpperCase()}</span>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={avatarBusy}
              aria-label={t.avatar}
              className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow disabled:opacity-60"
            >
              <Camera className="size-4" />
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPick} />
            <ImageEditor file={picked} onCancel={closeEditor} onSave={saveEdited} labels={p.editorLabels} />
          </div>
          <div className="min-w-0 flex-1 basis-40">
            <p className="text-xl font-bold">{p.user.name}</p>
            {p.user.username && <p className="text-sm font-medium text-foreground/80">@{p.user.username}</p>}
            <p className="truncate text-sm text-muted-foreground">{p.user.email}</p>
            {avatar && (
              <button
                type="button"
                className="mt-2 inline-flex items-center gap-1 text-sm text-danger"
                onClick={() =>
                  startAvatar(async () => {
                    await setAvatar(null);
                    setAvatarUrl(null);
                  })
                }
              >
                <Trash2 className="size-4" /> {t.removeAvatar}
              </button>
            )}
            {avatarBusy && <p className="mt-1 text-sm text-muted-foreground">…</p>}
            {avatarError && <p className="mt-1 text-sm text-danger">{avatarError}</p>}
          </div>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold sm:w-auto">
              <Pencil className="size-4" /> {t.edit}
            </button>
          )}
        </div>

        {/* Public profile: link, copy, and how complete it is. */}
        <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-muted/60 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={p.publicHref} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
              <ExternalLink className="size-4" /> {p.pt.viewPublic}
            </Link>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(p.origin + p.publicHref).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                });
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold"
            >
              <Copy className="size-4" /> {copied ? p.pt.copied : p.pt.copyLink}
            </button>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium">
              <span>{p.pt.completeness}</span>
              <span className="tabular-nums">{complete}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-background">
              <div className="h-full rounded-full bg-success transition-all" style={{ width: `${complete}%` }} />
            </div>
            {complete < 100 && <p className="mt-1.5 text-xs text-muted-foreground">{p.pt.completeTip}</p>}
          </div>
        </div>

        {editing ? (
          <form
            action={(fd) =>
              startSave(async () => {
                const r = await saveProfile(null, fd);
                setState(r);
                if (r?.ok) {
                  setEditing(false);
                  router.refresh();
                }
              })
            }
            className="mt-6 grid gap-4 sm:grid-cols-2"
          >
            <Field label={t.name} name="name" defaultValue={p.user.name} error={state?.fieldErrors?.name} required />
            <UsernameField t={p.pt} initial={p.user.username ?? ""} userId={p.user.id} origin={p.origin.replace(/^https?:\/\//, "") + "/" + p.locale} error={state?.fieldErrors?.username} />
            <Field label={t.institution} name="institution" defaultValue={p.profile.institution} />
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t.level}
              <select name="levelSlug" defaultValue={p.profile.levelSlug} className={fieldClass}>
                <option value="">{t.none}</option>
                {p.levels.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <Field label={t.district} name="district" defaultValue={p.profile.district} />
            <Field label={t.phone} name="phone" defaultValue={p.profile.phone} error={state?.fieldErrors?.phone} />
            <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">
              {t.bio}
              <textarea name="bio" defaultValue={p.profile.bio} rows={3} maxLength={500} className={fieldClass} />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" disabled={saving} className="rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground disabled:opacity-60">
                {saving ? "…" : t.save}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-border px-5 py-2.5">
                {t.cancel}
              </button>
            </div>
          </form>
        ) : (
          <>
            {filled.length > 0 && (
              <dl className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {filled.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="whitespace-pre-wrap text-sm">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {(missing.length > 0 || !avatar) && (
              <div className="mt-5 flex flex-wrap gap-2" data-missing>
                {!avatar && (
                  <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
                    <Plus className="size-3.5" /> {t.photo}
                  </button>
                )}
                {missing.map((k) => (
                  <button key={k} type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
                    <Plus className="size-3.5" /> {k}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {state?.ok && !editing && <p className="mt-4 text-sm text-success">{t.saved}</p>}
      </section>

      {p.hasPassword && <ChangePassword t={t} authT={p.authT} />}
    </div>
  );
}

function Field({ label, name, defaultValue, error, required }: { label: string; name: string; defaultValue: string; error?: string; required?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <input name={name} defaultValue={defaultValue} required={required} className={fieldClass} />
      {error && <span className="text-xs text-danger">{error}</span>}
    </label>
  );
}

function ChangePassword({ t, authT }: { t: Dict["account"]; authT: Dict["auth"] }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <section id="password" className="scroll-mt-24 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <h2 className="mb-4 text-lg font-semibold">{t.password}</h2>
      <form
        method="post"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          if (f.get("newPassword") !== f.get("confirm")) return setMsg({ ok: false, text: authT.mismatch });
          setBusy(true);
          const { error } = await authClient.changePassword({
            currentPassword: String(f.get("currentPassword")),
            newPassword: String(f.get("newPassword")),
            revokeOtherSessions: true,
          });
          setBusy(false);
          if (error) setMsg({ ok: false, text: error.status === 400 || error.status === 401 ? authT.invalid : authT.error });
          else {
            form.reset();
            setMsg({ ok: true, text: t.changed });
          }
        }}
      >
        <div className="sm:col-span-2">
          <PasswordInput name="currentPassword" label={t.currentPassword} autoComplete="current-password" />
        </div>
        <PasswordInput name="newPassword" label={authT.newPassword} autoComplete="new-password" />
        <PasswordInput name="confirm" label={authT.confirmPassword} autoComplete="new-password" />
        {msg && <p className={`text-sm sm:col-span-2 ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
        <button type="submit" disabled={busy} className="w-fit rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground disabled:opacity-60">
          {busy ? "…" : authT.savePassword}
        </button>
      </form>
    </section>
  );
}
