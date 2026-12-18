import type { Metadata } from "next";
import { Database, Globe, ShieldCheck, UserCheck } from "lucide-react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { AdminHostSwitch } from "@/components/admin/admin-host-switch";
import { SiteAccessForm, SiteSwitch } from "@/components/admin/site-switch";
import { AdminHeader, Card } from "@/components/admin/ui";
import { neonUsage } from "@/lib/admin/usage";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { env } from "@/lib/env";
import { getAdminHostOnly, getSiteState } from "@/lib/site";
import { isSiteOpen } from "@/lib/site/state";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Site & database" };

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + " (Dhaka)";

/**
 * Super admin: close the whole site before launch so nothing wakes the database (Neon bills while
 * it is awake), and see whether the database is asleep. Closing doesn't lock this browser out.
 */
export default async function SitePage({ params }: PageProps<"/[lang]/admin/site">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [{ state, available }, neon] = await Promise.all([getSiteState().catch(() => ({ state: null, available: false })), neonUsage({ billed: false })]);
  const open = isSiteOpen(state);
  const adminHost = env("ADMIN_HOST");
  const adminOnly = adminHost ? await getAdminHostOnly().catch(() => false) : false;
  const onAdminHost = !!adminHost && (await headers()).get("host") === adminHost;
  const timed = open && state?.mode === "closed" && state.until;
  const prod = neon.ok ? (neon.data.computes.find((c) => c.branch === "production") ?? neon.data.computes[0]) : null;
  const awake = prod?.state === "active";

  return (
    <>
      <AdminHeader title="Site & database" text="Keep the site closed until launch: nothing then wakes the database, so it sleeps and costs almost nothing." />
      <div className="flex flex-col gap-4">
        <Card>
          <div className="mb-4 flex items-start gap-3">
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", open ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
              <Globe className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-bold">{open ? (timed ? "Open for now" : "Open") : "Closed"}</p>
              <p className="text-sm text-muted-foreground">
                {!available
                  ? "The switch isn't available here (no SITE binding, e.g. local development)."
                  : timed
                    ? `Closes by itself at ${when(state.until!)}.`
                    : open
                      ? "Everyone can use the site."
                      : "Visitors see a “closed for now” page. You and the people allowed below still get in."}
                {state?.at && ` Last changed ${when(state.at)}.`}
              </p>
            </div>
          </div>
          {available && <SiteSwitch open={open} />}
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Closed: every page shows a short bilingual “closed for now” page, the APIs answer 503 and the 3-hourly database jobs skip.</li>
            <li>While closed, only the roles and people allowed below can use the site (they sign in from the closed page). Search engines don&apos;t mind a few days; weeks can drop pages.</li>
            <li>You are never locked out: the closed page has an “Invited? Sign in” link, and super admins always get in. GitHub → Actions → “Site switch” works too.</li>
            <li>Deploys, the weekly backup and local development still wake the database for a few minutes.</li>
          </ul>
        </Card>
        {available && adminHost && (
          <Card>
            <div className="mb-4 flex items-start gap-3">
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", adminOnly ? "bg-success-soft text-success" : "bg-muted")}>
                <ShieldCheck className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-bold">Admin address</p>
                <p className="text-sm text-muted-foreground">
                  {adminOnly ? `The admin opens only at ${adminHost}; the main site's /admin goes there.` : `The admin works at ${adminHost} and on the main site.`} Signing in there is a separate login (its own session), and it is never indexed.
                  {!adminOnly && " Switch it on from the admin address itself — that shows the address works before the main site's admin is sent there."}
                </p>
              </div>
            </div>
            <AdminHostSwitch on={adminOnly} host={adminHost} here={onAdminHost} />
            <p className="mt-3 text-xs text-muted-foreground">
              For a second lock, put Cloudflare Access in front of {adminHost} (Zero Trust → Access → Applications → Self-hosted, allow only your e-mails). Then only those people even see the sign-in page.
            </p>
          </Card>
        )}
        {available && (
          <Card>
            <div className="mb-4 flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted">
                <UserCheck className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-bold">Who gets in while closed</p>
                <p className="text-sm text-muted-foreground">Choose roles and people who can still use the site, and what bots get. Changes apply within a minute.</p>
              </div>
            </div>
            <SiteAccessForm roles={state?.allow?.roles ?? []} users={state?.allow?.users ?? []} bots={state?.bots ?? "allow"} />
          </Card>
        )}
        <Card>
          <div className="flex items-start gap-3">
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", !prod ? "bg-muted text-muted-foreground" : awake ? "bg-warning-soft text-warning" : "bg-success-soft text-success")}>
              <Database className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-bold">Database {prod ? (awake ? "awake" : "asleep") : "status unknown"}</p>
              <p className="text-sm text-muted-foreground">
                {prod
                  ? `${awake ? "It is running now (this page woke it too)." : "Suspended: it costs nothing for compute."} It sleeps ${prod.suspendSeconds ? Math.round(prod.suspendSeconds / 60) : 5} minutes after the last request.${prod.lastActive ? ` Last active ${when(prod.lastActive)}.` : ""}`
                  : neon.ok
                    ? "No compute found."
                    : `Neon isn't connected: ${neon.missing?.join(", ") ?? neon.error}.`}
              </p>
              {neon.ok && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Plan {neon.data.plan.id} · stored data {(neon.data.storageBytes / 1024 ** 3).toFixed(2)} GB · compute this period {neon.data.cuHours.toFixed(1)} CU-hours
                </p>
              )}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
