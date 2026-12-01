"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { setBanned, setRole } from "@/app/actions/users";
import { input } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

const ROLES = ["student", "teacher", "editor", "admin", "super_admin"];

export function UserRowActions({ userId, role, banned, self }: { userId: string; role: string; banned: boolean; self: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  if (self) return <span className="text-xs text-muted-foreground">you</span>;
  const run = (fn: () => Promise<{ error?: string } | null>) =>
    start(async () => {
      const r = await fn();
      setError(r?.error ?? null);
      router.refresh();
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select defaultValue={role} disabled={pending} onChange={(e) => run(() => setRole(userId, e.target.value))} className={cn(input, "w-36")} aria-label="role">
        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <button type="button" disabled={pending} onClick={() => run(() => setBanned(userId, !banned))} className={`text-xs font-semibold ${banned ? "text-success" : "text-danger"}`}>
        {banned ? "Unblock" : "Block"}
      </button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}
