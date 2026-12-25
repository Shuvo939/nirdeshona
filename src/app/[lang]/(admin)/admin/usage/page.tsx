import type { Metadata } from "next";
import { Bot, Cloud, Database, LayoutDashboard, Mail, Sparkles } from "@/components/icons";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RefreshButton } from "@/components/admin/refresh-button";
import { AdminHeader, AdminTabs } from "@/components/admin/ui";
import { AiTab } from "@/components/admin/usage/tab-ai";
import { AutopilotTab } from "@/components/admin/usage/tab-autopilot";
import { CloudflareTab } from "@/components/admin/usage/tab-cloudflare";
import { DatabaseTab } from "@/components/admin/usage/tab-database";
import { EmailTab } from "@/components/admin/usage/tab-email";
import { OverviewTab } from "@/components/admin/usage/tab-overview";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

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
        text="What each service costs this month, read live from its API, and the database autopilot."
        action={<RefreshButton />}
        tabs={
          <AdminTabs
            label="Usage sections"
            items={TABS.map((t) => ({ href: t.id === "overview" ? base : `${base}?tab=${t.id}`, label: t.label, icon: <t.icon className="size-4" />, active: t.id === tab }))}
          />
        }
      />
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
