"use client";

import { KeyRound, Loader2, LogOut, MailCheck, ShieldBan, ShieldCheck, Trash2, UserPen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { blockUser, deleteUser, renameUser, saveStaffNote, sendResetLink, setMemberRole, setRole, signOutUser, unblockUser, verifyEmail } from "@/app/actions/users";
import { Overlay } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { btnGhost, btnPrimary, input } from "./ui";

// Super admin is granted in the database only, never from the site.
const ROLES = ["student", "teacher", "editor", "admin"];
const DURATIONS: [string, number | null][] = [
  ["1 day", 1],
  ["7 days", 7],
  ["30 days", 30],
  ["Until lifted", null],
];

type Props = {
  id: string;
  name: string;
  email: string;
  role: string;
  /** Member roles held (teacher, writer, tutor); tutor follows from a verified tutor profile. */
  memberRoles?: string[];
  banned: boolean;
  verified: boolean;
  note: string | null;
  self: boolean;
  /** Whether this admin may change this account (admins can't touch admin accounts). */
  canEdit: boolean;
  listHref: string;
};

/** Every admin action for one account, each with feedback; risky ones ask first. */
export function UserManage(p: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dialog, setDialog] = useState<"block" | "delete" | "rename" | null>(null);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState<number | null>(7);
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState(p.name);
  const [note, setNote] = useState(p.note ?? "");

  const run = (fn: () => Promise<{ ok?: boolean; error?: string } | null>, done: string, after?: () => void) =>
    start(async () => {
      const r = await fn().catch(() => ({ error: "Something went wrong." }));
      if (r?.error) setMsg({ ok: false, text: r.error });
      else {
        setMsg({ ok: true, text: done });
        setDialog(null);
        after?.();
        router.refresh();
      }
    });

  if (p.self) return <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">This is your own account — manage it from your account page.</p>;
  if (p.role === "super_admin") return <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">Super admin accounts are managed in the database only — they can&apos;t be changed, blocked or deleted from the site.</p>;
  if (!p.canEdit) return <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">Only a super admin can change admin accounts.</p>;

  const action = "flex items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 text-left text-sm font-semibold transition hover:bg-muted disabled:opacity-50";

  return (
    <div className="flex flex-col gap-3">
      {msg && <p className={cn("rounded-xl px-3 py-2.5 text-sm", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Staff level <span className="text-xs font-normal text-muted-foreground">Opens the admin console. &ldquo;student&rdquo; = a member with no console access.</span>
        <select
          defaultValue={p.role}
          disabled={pending}
          onChange={(e) => run(() => setRole(p.id, e.target.value), `Role changed to ${e.target.value.replace("_", " ")}.`)}
          className={cn(input, "h-11")}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r.replace("_", " ")}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-1.5 text-sm font-medium">
        <legend className="mb-1.5">
          Member roles <span className="text-xs font-normal text-muted-foreground">Any number, beside the staff level. Shown in Studio on the main site.</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {(["teacher", "writer", "tutor"] as const).map((r) => {
            const on = p.memberRoles?.includes(r) ?? false;
            const fixed = r === "tutor"; // from tutor verification only
            return (
              <label key={r} className={cn("inline-flex items-center gap-2 rounded-full border border-border px-3 py-2", fixed && "opacity-70")} title={fixed ? "Set by tutor verification (Tutors page)" : undefined}>
                <input type="checkbox" checked={on} disabled={pending || fixed} onChange={(e) => run(() => setMemberRole(p.id, r, e.target.checked), `${r} ${e.target.checked ? "granted" : "removed"}.`)} className="size-4 accent-current" />
                <span className="capitalize">{r}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-2 sm:grid-cols-2">
        {p.banned ? (
          <button type="button" disabled={pending} className={action} onClick={() => run(() => unblockUser(p.id), "Unblocked.")}>
            <ShieldCheck className="size-[18px] text-success" /> Unblock account
          </button>
        ) : (
          <button type="button" disabled={pending} className={cn(action, "text-danger")} onClick={() => setDialog("block")}>
            <ShieldBan className="size-[18px]" /> Block account…
          </button>
        )}
        <button type="button" disabled={pending} className={action} onClick={() => run(() => signOutUser(p.id), "Signed out of every device.")}>
          <LogOut className="size-[18px] text-muted-foreground" /> Sign out everywhere
        </button>
        <button type="button" disabled={pending} className={action} onClick={() => run(() => sendResetLink(p.id), `Reset link sent to ${p.email}.`)}>
          <KeyRound className="size-[18px] text-muted-foreground" /> Send password reset link
        </button>
        {!p.verified && (
          <button type="button" disabled={pending} className={action} onClick={() => run(() => verifyEmail(p.id), "E-mail marked as verified.")}>
            <MailCheck className="size-[18px] text-muted-foreground" /> Mark e-mail verified
          </button>
        )}
        <button type="button" disabled={pending} className={action} onClick={() => setDialog("rename")}>
          <UserPen className="size-[18px] text-muted-foreground" /> Edit name…
        </button>
      </div>

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveStaffNote(p.id, note), "Note saved.");
        }}
      >
        <label className="text-sm font-medium" htmlFor="staff-note">
          Private staff note <span className="font-normal text-muted-foreground">(never shown to the member)</span>
        </label>
        <textarea
          id="staff-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={2000}
          className={cn(input, "rounded-2xl")}
          placeholder="e.g. Asked for teacher access on 4 Dec; waiting for proof."
        />
        <button className={cn(btnGhost, "self-start")} disabled={pending}>
          Save note
        </button>
      </form>

      {p.role === "student" && (
        <button
          type="button"
          disabled={pending}
          onClick={() => setDialog("delete")}
          className="mt-2 flex items-center gap-2 self-start rounded-full px-3 py-2 text-sm font-semibold text-danger hover:bg-danger-soft"
        >
          <Trash2 className="size-4" /> Delete this account…
        </button>
      )}
      {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}

      <Overlay open={dialog === "block"} onClose={() => setDialog(null)} side="center" title="Block account" z={90}>
        <form
          className="flex flex-col gap-3 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => blockUser(p.id, reason, days), days ? `Blocked for ${days} day(s).` : "Blocked until lifted.");
          }}
        >
          <p className="text-sm text-muted-foreground">{p.name} is signed out at once and can&rsquo;t sign in while blocked.</p>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Reason
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} required minLength={3} className={cn(input, "h-11")} placeholder="Spam comments, abuse, fake account…" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            {DURATIONS.map(([label, d]) => (
              <button
                key={label}
                type="button"
                onClick={() => setDays(d)}
                className={cn("h-10 rounded-xl border text-sm font-medium", days === d ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}
              >
                {label}
              </button>
            ))}
          </div>
          <button className={cn(btnPrimary, "h-11 bg-danger text-white hover:opacity-90")} disabled={pending}>
            Block
          </button>
        </form>
      </Overlay>

      <Overlay open={dialog === "rename"} onClose={() => setDialog(null)} side="center" title="Edit name" z={90}>
        <form
          className="flex flex-col gap-3 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => renameUser(p.id, name), "Name updated.");
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} className={cn(input, "h-11")} />
          <button className={cn(btnPrimary, "h-11")} disabled={pending}>
            Save
          </button>
        </form>
      </Overlay>

      <Overlay open={dialog === "delete"} onClose={() => setDialog(null)} side="center" title="Delete account" z={90}>
        <form
          className="flex flex-col gap-3 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => deleteUser(p.id, confirm),
              "Deleted.",
              () => router.push(p.listHref),
            );
          }}
        >
          <p className="text-sm text-muted-foreground">
            This removes the account and everything tied to it (profile, attempts, comments, enrolments). It can&rsquo;t be undone. Type <b className="text-foreground">{p.email}</b> to confirm.
          </p>
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} className={cn(input, "h-11")} autoComplete="off" />
          <button className={cn(btnPrimary, "h-11 bg-danger text-white hover:opacity-90")} disabled={pending || confirm.trim().toLowerCase() !== p.email.toLowerCase()}>
            Delete permanently
          </button>
        </form>
      </Overlay>
    </div>
  );
}

/** Sign one device out (the sessions list on the detail page). */
export function RevokeSession({ userId, sessionId }: { userId: string; sessionId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await signOutUser(userId, sessionId), router.refresh()))}
      className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-50"
    >
      {pending ? "…" : "Sign out"}
    </button>
  );
}
