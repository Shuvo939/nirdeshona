"use client";

import { ChevronRight, ShieldBan } from "lucide-react";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";

import { bulkUsers } from "@/app/actions/users";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatDate } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { BulkList } from "./bulk-select";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  banned: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  attempts: number;
  comments: number;
  courses: number;
  providers: string[];
};

const ROLE_TONE: Record<string, string> = {
  super_admin: "bg-foreground text-background",
  admin: "bg-foreground/85 text-background",
  editor: "bg-muted text-foreground",
  teacher: "bg-muted text-foreground",
  student: "border border-border text-muted-foreground",
};

/** Members as cards (phones) / rows (desktop) with bulk block, unblock and verify. */
export function UserList({ rows, base, meId }: { rows: UserRow[]; base: string; meId: string }) {
  const router = useRouter();
  const run = (action: "block" | "unblock" | "verify") => (ids: string[]) => bulkUsers(ids, action).then(() => router.refresh());
  return (
    <BulkList
      ids={rows.filter((r) => r.id !== meId && r.role !== "super_admin").map((r) => r.id)}
      actions={[
        { label: "Verify email", run: run("verify") },
        { label: "Unblock", run: run("unblock") },
        { label: "Block", run: run("block"), danger: true },
      ]}
    >
      {({ selected, toggle }) => (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
          {rows.map((u) => (
            <li key={u.id} className={cn("flex items-center gap-3 px-3 py-3 sm:px-4", selected.has(u.id) && "bg-muted/60")}>
              {/* Your own row and super admins (database only) can't be bulk-edited; a disabled box keeps the rows aligned instead of a blank gap. */}
              <input
                type="checkbox"
                aria-label={`select ${u.name}`}
                className="size-4 shrink-0 accent-[var(--primary)] disabled:opacity-30"
                checked={u.id !== meId && u.role !== "super_admin" && selected.has(u.id)}
                disabled={u.id === meId || u.role === "super_admin"}
                onChange={() => toggle(u.id)}
              />
              <Link href={`${base}/${u.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                <UserAvatar name={u.name} image={u.image} className="size-10 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-semibold group-hover:underline">{u.name}</span>
                    {u.banned && <ShieldBan className="size-4 shrink-0 text-danger" aria-label="blocked" />}
                    {u.id === meId && <span className="shrink-0 text-xs text-muted-foreground">(you)</span>}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className={cn("rounded-full px-2 py-0.5 font-semibold capitalize", ROLE_TONE[u.role])}>{u.role.replace("_", " ")}</span>
                    {!u.emailVerified && <span className="rounded-full bg-warning-soft px-2 py-0.5 font-semibold text-warning">unverified</span>}
                    {u.providers.includes("google") && <span className="rounded-full border border-border px-2 py-0.5 text-muted-foreground">Google</span>}
                    <span className="text-muted-foreground sm:hidden">· {u.lastSignInAt ? formatDate(new Date(u.lastSignInAt), "en") : "never signed in"}</span>
                  </span>
                </span>
                <span className="hidden w-28 shrink-0 text-xs text-muted-foreground sm:block">
                  <span className="block">Joined {formatDate(new Date(u.createdAt), "en")}</span>
                  <span className="block">{u.lastSignInAt ? `Seen ${formatDate(new Date(u.lastSignInAt), "en")}` : "Never signed in"}</span>
                </span>
                <span className="hidden w-40 shrink-0 gap-3 text-center text-xs text-muted-foreground md:flex">
                  <span className="flex-1">
                    <b className="block text-sm text-foreground tabular-nums">{u.attempts}</b>exams
                  </span>
                  <span className="flex-1">
                    <b className="block text-sm text-foreground tabular-nums">{u.courses}</b>courses
                  </span>
                  <span className="flex-1">
                    <b className="block text-sm text-foreground tabular-nums">{u.comments}</b>comments
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </BulkList>
  );
}
