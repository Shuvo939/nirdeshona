import type { Metadata } from "next";
import { ChevronRight, Database, Globe, Info, ShieldCheck, UserCheck } from "@/components/icons";
import { notFound } from "next/navigation";

import { SiteAccessForm, SiteSwitch } from "@/components/admin/site-switch";
import { AdminHeader, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { neonUsage } from "@/lib/admin/usage";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { env } from "@/lib/env";
import { getSiteState } from "@/lib/site";
import { isSiteOpen } from "@/lib/site/state";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Site access" };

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
  const timed = open && state?.mode === "closed" && state.until;
  const prod = neon.ok ? (neon.data.computes.find((c) => c.branch === "production") ?? neon.data.computes[0]) : null;
  const awake = prod?.state === "active";

  const base = `/${lang}/admin`;
  const dbTone = !prod ? "bg-muted text-muted-foreground" : awake ? "bg-warning-soft text-warning" : "bg-success-soft text-success";

  return (
    <>
      <AdminHeader title="Site access" text="Open or close the whole site. Closed until launch, nothing wakes the database, so it sleeps and costs almost nothing." />
      <div className="flex flex-col gap-4">
        {/* 1. The switch: the one thing this page is for. */}
        <Card>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", open ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
                <Globe className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">The site is</p>
                <p className="text-xl font-bold">{open ? (timed ? "Open for now" : "Open") : "Closed"}</p>
                <p className="text-sm text-muted-foreground">
                  {!available
                    ? "The switch isn't available here (no SITE binding, e.g. local development)."
                    : timed
                      ? `Closes by itself at ${when(state.until!)}.`
                      : open
                        ? "Everyone can use the site."
                        : "Visitors see a short “closed for now” page. You and the people allowed below still get in."}
                  {state?.at && ` Last changed ${when(state.at)}.`}
                </p>
              </div>
            </div>
          </div>
          {available && <div className="mt-4 border-t border-border pt-4"><SiteSwitch open={open} /></div>}
          {/* The database line: its full numbers live in Usage → Database. */}
          <Link href={`${base}/usage?tab=database`} className="mt-4 flex items-center gap-3 rounded-2xl bg-muted/60 px-3 py-2.5 text-sm hover:bg-muted">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl", dbTone)}>
              <Database className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-semibold">Database {prod ? (awake ? "awake" : "asleep") : "status unknown"}</span>
              <span className="text-muted-foreground">
                {prod
                  ? ` · ${awake ? "running now (this page woke it too)" : "costs nothing for compute"} · sleeps ${prod.suspendSeconds ? Math.round(prod.suspendSeconds / 60) : 5} min after the last request`
                  : neon.ok
                    ? " · no compute found"
                    : ` · Neon isn't connected (${neon.missing?.join(", ") ?? neon.error})`}
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </Card>

        {/* 2. Who still gets in while it is closed. */}
        {available && (
          <Card>
            <div className="mb-4 flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted">
                <UserCheck className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold">Who gets in while closed</h2>
                <p className="text-sm text-muted-foreground">Roles and people who can still use the site, and what bots get. Changes apply within a minute.</p>
              </div>
            </div>
            <SiteAccessForm roles={state?.allow?.roles ?? []} users={state?.allow?.users ?? []} bots={state?.bots ?? "allow"} />
          </Card>
        )}

        {/* 3. Good to know: how closing behaves, and where the admin lives. */}
        <Card>
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
            <Info className="size-5 text-muted-foreground" /> Good to know
          </h2>
          <ul className="flex flex-col divide-y divide-border text-sm">
            <li className="py-2.5 first:pt-0">
              <b>When closed</b>
              <span className="text-muted-foreground"> — every page shows a bilingual “closed for now” page, the APIs answer 503 and the 3-hourly database jobs skip. Search engines don&apos;t mind a few days; weeks can drop pages.</span>
            </li>
            <li className="py-2.5">
              <b>You are never locked out</b>
              <span className="text-muted-foreground"> — the closed page has an “Invited? Sign in” link and super admins always get in. GitHub → Actions → “Site switch” works too.</span>
            </li>
            <li className="py-2.5">
              <b>It still wakes for a few minutes</b>
              <span className="text-muted-foreground"> — for deploys, the weekly backup and local development.</span>
            </li>
            {adminHost && (
              <li className="flex gap-2 py-2.5 last:pb-0">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
                <span>
                  <b>The admin</b>
                  <span className="text-muted-foreground"> opens only at {adminHost}, behind Cloudflare Access, and is never indexed. Everyday work (grading, reviews, reports, inbox) is also on the main site under Dashboard → Today&apos;s work.</span>
                </span>
              </li>
            )}
          </ul>
        </Card>
      </div>
    </>
  );
}
