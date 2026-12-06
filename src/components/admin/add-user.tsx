"use client";

import { Loader2, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createUser } from "@/app/actions/users";
import { cn } from "@/lib/utils";

import { btnGhost, btnPrimary, input, Label } from "./ui";

const ROLE_LABEL: Record<string, string> = { student: "Student", teacher: "Teacher", editor: "Editor", admin: "Admin" }; // super admin: database only

/** "Add user" button + dialog on /admin/users. */
export function AddUser({ base, superAdmin }: { base: string; superAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const roles = superAdmin ? Object.keys(ROLE_LABEL) : ["student", "teacher", "editor"];

  return (
    <>
      <button type="button" className={btnPrimary} onClick={() => setOpen(true)}>
        <UserPlus className="size-4" /> Add user
      </button>
      {open && (
        <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => !pending && setOpen(false)}>
          <form
            role="dialog"
            aria-modal
            aria-label="Add user"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-float sm:rounded-3xl"
            action={(fd) =>
              start(async () => {
                setErrors({});
                setError(null);
                const r = await createUser({
                  name: String(fd.get("name") ?? ""),
                  email: String(fd.get("email") ?? ""),
                  role: String(fd.get("role") ?? "student") as "student",
                  locale: fd.get("locale") === "en" ? "en" : "bn",
                  verified: fd.get("verified") === "on",
                  password: String(fd.get("password") ?? ""),
                  sendLink: fd.get("sendLink") === "on",
                });
                if (r?.fieldErrors) return setErrors(r.fieldErrors);
                if (r?.ok && r.id) {
                  if (r.error) {
                    // Created, but the e-mail failed: say so, then open the new account.
                    setError(r.error);
                    setTimeout(() => router.push(`${base}/${r.id}`), 2500);
                    return;
                  }
                  router.push(`${base}/${r.id}`);
                  return;
                }
                setError(r?.error ?? "Something went wrong");
              })
            }
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add a user</h2>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <X className="size-5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Label text="Full name" error={errors.name} className="sm:col-span-2">
                <input name="name" required minLength={2} maxLength={80} className={cn(input, "h-10")} />
              </Label>
              <Label text="E-mail" error={errors.email} className="sm:col-span-2">
                <input name="email" type="email" required className={cn(input, "h-10")} autoComplete="off" />
              </Label>
              <Label text="Role">
                <select name="role" defaultValue="student" className={cn(input, "h-10")}>
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="E-mail language">
                <select name="locale" defaultValue="bn" className={cn(input, "h-10")}>
                  <option value="bn">বাংলা</option>
                  <option value="en">English</option>
                </select>
              </Label>
              <Label text="Temporary password (optional)" hint="Leave empty to let them set one from the e-mailed link." error={errors.password} className="sm:col-span-2">
                <input name="password" type="text" minLength={8} maxLength={128} className={cn(input, "h-10 font-mono")} autoComplete="new-password" />
              </Label>
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <input type="checkbox" name="verified" defaultChecked className="mt-0.5 size-4 accent-[var(--primary)]" />
                <span>
                  Mark e-mail as verified <span className="text-muted-foreground">— you know this address is theirs.</span>
                </span>
              </label>
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <input type="checkbox" name="sendLink" defaultChecked className="mt-0.5 size-4 accent-[var(--primary)]" />
                <span>
                  E-mail a &quot;set your password&quot; link <span className="text-muted-foreground">— they choose their own password.</span>
                </span>
              </label>
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className={btnGhost} onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button className={btnPrimary} disabled={pending}>
                {pending && <Loader2 className="size-4 animate-spin" />} Create account
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
