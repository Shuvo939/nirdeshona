"use client";

import { Bot, Clock, Loader2, Power, UserPlus, X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { claimSitePass, findSiteUser, saveSiteAccess, setSiteMode } from "@/app/actions/site";
import { cn } from "@/lib/utils";

import { ConfirmButton } from "./confirm-button";
import { btnGhost, btnPrimary, input } from "./ui";

/** Open / close buttons for /admin/site. */
export function SiteSwitch({ open }: { open: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = (input: Parameters<typeof setSiteMode>[0], done: string) =>
    start(async () => {
      setMsg(null);
      const res = await setSiteMode(input);
      if (res?.ok) {
        setMsg({ ok: true, text: `${done} Takes effect within about a minute.` });
        router.refresh();
      } else setMsg({ ok: false, text: res?.error ?? "Couldn't change it." });
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {[2, 6, 24].map((h) => (
          <button key={h} type="button" disabled={pending} className={btnGhost} onClick={() => run({ kind: "open-for", hours: h }, `Open for ${h} hours, then closed again.`)}>
            <Clock className="size-4" /> Open for {h} h
          </button>
        ))}
        <button type="button" disabled={pending} className={btnPrimary} onClick={() => run({ kind: "open" }, "Open, with no end time.")}>
          <Power className="size-4" /> Always open
        </button>
        <ConfirmButton confirmLabel="Yes, close the site" onConfirm={async () => run({ kind: "close" }, "Closed.")}>
          <Power className="size-4" /> {open ? "Close the site" : "Close now"}
        </ConfirmButton>
        {pending && <Loader2 className="size-5 animate-spin self-center text-muted-foreground" />}
      </div>
      {msg && <p className={cn("text-sm", msg.ok ? "text-success" : "text-danger")}>{msg.text}</p>}
    </div>
  );
}

/** Gives a super admin's browser the pass that gets through a closed site (once per tab). */
export function SitePassClaim() {
  useEffect(() => {
    if (sessionStorage.getItem("nd-site-pass")) return;
    claimSitePass()
      .then((r) => r?.ok && sessionStorage.setItem("nd-site-pass", "1"))
      .catch(() => {});
  }, []);
  return null;
}

type Allowed = { id: string; email: string; name: string };
type BotRule = "same" | "allow" | "block";
const ROLE_LABELS: { id: "student" | "teacher" | "editor" | "admin"; label: string; note: string }[] = [
  { id: "admin", label: "Admins", note: "" },
  { id: "editor", label: "Editors", note: "" },
  { id: "teacher", label: "Teachers", note: "" },
  { id: "student", label: "Students", note: "every other signed-in account" },
];
const BOT_RULES: { id: BotRule; label: string; note: string }[] = [
  { id: "same", label: "Same as everyone", note: "Crawlers see what visitors see." },
  { id: "allow", label: "Let search engines and link previews in (default)", note: "Google, Bing and other search engines still read the pages while the site is closed, so search results stay; Facebook, WhatsApp, Telegram and other link previews still show a title and picture. Their visits can wake the database." },
  { id: "block", label: "Keep crawlers out", note: "All crawlers get a 503, even while the site is open. Saves the most, but search engines stop indexing — use only before launch." },
];

/** Who still gets in while the site is closed, and what crawlers get. */
export function SiteAccessForm({ roles: initialRoles, users: initialUsers, bots: initialBots }: { roles: string[]; users: Allowed[]; bots: BotRule }) {
  const router = useRouter();
  const [roles, setRoles] = useState<string[]>(initialRoles);
  const [users, setUsers] = useState<Allowed[]>(initialUsers);
  const [bots, setBots] = useState<BotRule>(initialBots);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const add = () =>
    start(async () => {
      setMsg(null);
      const res = await findSiteUser(email);
      if (!res.user) return setMsg({ ok: false, text: res.error ?? "Not found." });
      const u = res.user;
      if (u.role === "super_admin") return setMsg({ ok: true, text: `${u.email} is a super admin and always gets in.` });
      if (!users.some((x) => x.id === u.id)) setUsers([...users, { id: u.id, email: u.email, name: u.name }]);
      setEmail("");
    });

  const save = () =>
    start(async () => {
      setMsg(null);
      const res = await saveSiteAccess({ roles: roles as ("student" | "teacher" | "editor" | "admin")[], users, bots });
      if (res?.ok) {
        setMsg({ ok: true, text: "Saved. Takes effect within about a minute." });
        router.refresh();
      } else setMsg({ ok: false, text: res?.error ?? "Couldn't save." });
    });

  return (
    <div className="flex flex-col gap-5">
      <section>
        <p className="mb-1 text-sm font-semibold">While closed, these roles still get in</p>
        <p className="mb-2 text-xs text-muted-foreground">Super admins always get in. Others sign in from the closed page&apos;s “Invited? Sign in” link.</p>
        <div className="flex flex-wrap gap-2">
          {ROLE_LABELS.map((r) => {
            const on = roles.includes(r.id);
            return (
              <label key={r.id} className={cn("inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm", on ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => setRoles(on ? roles.filter((x) => x !== r.id) : [...roles, r.id])} />
                {r.label}
                {r.note && <span className="text-xs opacity-75">({r.note})</span>}
              </label>
            );
          })}
        </div>
      </section>

      <section>
        <p className="mb-2 text-sm font-semibold">…and these people</p>
        <div className="flex flex-wrap gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="name@example.com"
            className={cn(input, "min-w-0 flex-1 sm:max-w-xs")}
          />
          <button type="button" className={btnGhost} disabled={pending || !email} onClick={add}>
            <UserPlus className="size-4" /> Add
          </button>
        </div>
        {users.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1.5">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-sm">
                <span className="min-w-0 truncate">
                  <span className="font-medium">{u.name}</span> <span className="text-muted-foreground">{u.email}</span>
                </span>
                <button type="button" aria-label={`Remove ${u.email}`} className="shrink-0 rounded-full p-1 hover:bg-muted" onClick={() => setUsers(users.filter((x) => x.id !== u.id))}>
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
          <Bot className="size-4" /> Bots and crawlers
        </p>
        <div className="flex flex-col gap-2">
          {BOT_RULES.map((b) => (
            <label key={b.id} className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-sm", bots === b.id ? "border-foreground" : "border-border hover:bg-muted")}>
              <input type="radio" name="bots" className="mt-1" checked={bots === b.id} onChange={() => setBots(b.id)} />
              <span>
                <span className="block font-semibold">{b.label}</span>
                <span className="text-muted-foreground">{b.note}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={btnPrimary} disabled={pending} onClick={save}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : null} Save access
        </button>
        {msg && <p className={cn("text-sm", msg.ok ? "text-success" : "text-danger")}>{msg.text}</p>}
      </div>
    </div>
  );
}
