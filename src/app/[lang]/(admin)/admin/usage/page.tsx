import type { Metadata } from "next";
import { Bot, Cloud, Database, LayoutDashboard, Mail, RefreshCw, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AdminHeader } from "@/components/admin/ui";
import { AiTab } from "@/components/admin/usage/tab-ai";
import { AutopilotTab } from "@/components/admin/usage/tab-autopilot";
import { CloudflareTab } from "@/components/admin/usage/tab-cloudflare";
import { DatabaseTab } from "@/components/admin/usage/tab-database";
import { EmailTab } from "@/components/admin/usage/tab-email";
import { OverviewTab } from "@/components/admin/usage/tab-overview";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Usage & billing" };

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "autopilot", label: "Autopilot", icon: Sparkles },
  { id: "database", label: "Database", icon: Database },
  { id: "cloudflare", label: "Cloudflare", icon: Cloud },
  { id: "email", label: "E-mail", icon: Mail },
  { id: "ai", label: "AI", icon: Bot },
] as const;
type TabId = (typeof TABS)[number]["id"];

/**
 * Super admin: every service's plan, usage and estimated bill, and the database autopilot.
 * One tab at a time: each tab asks only its own vendors, so the page stays fast.
 */
export default async function UsagePage({ params, searchParams }: PageProps<"/[lang]/admin/usage">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const raw = (await searchParams).tab;
  const tab: TabId = TABS.some((t) => t.id === raw) ? (raw as TabId) : "overview";
  const base = `/${lang}/admin/usage`;

  return (
    <>
      <AdminHeader
        title="Usage & billing"
        text="Plans are read from each vendor's API, usage is live, and the bill is estimated from list prices."
        action={
          <a href={tab === "overview" ? base : `${base}?tab=${tab}`} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold">
            <RefreshCw className="size-4" /> Refresh
          </a>
        }
      />
      <nav aria-label="Usage sections" className="sticky top-14 z-20 -mx-4 mb-4 border-b border-border bg-background/90 px-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-1.5 sm:py-1.5">
        <ul className="no-scrollbar flex gap-1 overflow-x-auto">
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <li key={t.id} className="shrink-0">
                <Link
                  href={t.id === "overview" ? base : `${base}?tab=${t.id}`}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition sm:h-9 sm:rounded-xl sm:border-b-0",
                    active ? "border-foreground text-foreground sm:bg-foreground sm:text-background" : "border-transparent text-muted-foreground hover:text-foreground sm:hover:bg-muted",
                  )}
                >
                  <t.icon className="size-4" /> {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <Suspense key={tab} fallback={<TabSkeleton />}>
        {tab === "overview" && <OverviewTab base={base} />}
        {tab === "autopilot" && <AutopilotTab />}
        {tab === "database" && <DatabaseTab />}
        {tab === "cloudflare" && <CloudflareTab />}
        {tab === "email" && <EmailTab />}
        {tab === "ai" && <AiTab />}
      </Suspense>
    </>
  );
}

function TabSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-3xl bg-muted" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-3xl bg-muted" />
    </div>
  );
}
