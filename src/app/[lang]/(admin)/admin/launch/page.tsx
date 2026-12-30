import type { Metadata } from "next";
import { CheckCircle2, CircleAlert, CircleDashed, ExternalLink } from "@/components/icons";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { AdminHeader, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { getAdSettings } from "@/lib/ads";
import { REPO, repoSeen } from "@/lib/admin/repo";
import { requireRole } from "@/lib/auth/session";
import { getAutopilot } from "@/lib/autopilot/run";
import { env } from "@/lib/env";
import { getArchiveSettings } from "@/lib/exam/archive";
import { isLocale } from "@/lib/i18n/config";
import { getSiteState } from "@/lib/site";
import { isSiteOpen } from "@/lib/site/state";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Launch checklist" };

type Status = "ok" | "todo" | "warn" | "manual";
type Item = { status: Status; title: string; text: ReactNode; href?: string; external?: boolean };

/**
 * Owners: what is ready for launch and what isn't. Checked items are read live (settings, secrets
 * present — never their values); "do once" items live in other dashboards and are only listed.
 */
export default async function LaunchPage({ params }: PageProps<"/[lang]/admin/launch">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const base = `/${lang}/admin`;
  const [site, archive, autopilot, ads, repo] = await Promise.all([
    getSiteState().catch(() => ({ state: null, available: false })),
    getArchiveSettings().catch(() => null),
    getAutopilot().catch(() => null),
    getAdSettings().catch(() => null),
    repoSeen(),
  ]);
  const has = (n: string) => !!env(n);
  const ai = ["GEMINI_API_KEY", "DEEPSEEK_API_KEY", "GROQ_API_KEY"].filter(has).length;
  const open = isSiteOpen(site.state);
  const timed = open && site.state?.mode === "closed";
  const adminHost = env("ADMIN_HOST");

  const groups: { title: string; items: Item[] }[] = [
    {
      title: "Site and sign-in",
      items: [
        {
          status: open && !timed ? "ok" : "todo",
          title: open && !timed ? "The site is open" : timed ? "Open for now (closes by itself)" : "The site is closed",
          text: "Open it for good on launch day. While closed, nothing wakes the database.",
          href: `${base}/site`,
        },
        { status: has("AUTH_SECRET") ? "ok" : "warn", title: "Sign-in secret", text: has("AUTH_SECRET") ? "Set (the value is never shown here)." : "Missing: sessions can't be trusted. Run the deploy again." },
        { status: has("RESEND_API_KEY") ? "ok" : "warn", title: "E-mail (Resend)", text: has("RESEND_API_KEY") ? "Set: codes and notifications are sent." : "Missing: sign-in codes and resets won't arrive." },
        { status: ai > 0 ? "ok" : "warn", title: "AI for grading and Disha", text: `${ai} of 3 providers set (Gemini, DeepSeek, Groq). One is enough; more is a fallback.` },
        {
          status: adminHost ? "ok" : "manual",
          title: "Admin on its own address",
          text: adminHost ? `Only at ${adminHost} (always).` : "Set ADMIN_HOST for the deployment.",
          href: `${base}/site`,
        },
        {
          status: "manual",
          title: "Cloudflare Access in front of the admin",
          text: `Zero Trust → Access → Applications → Self-hosted → ${adminHost ?? "admin.nirdeshona.com"}, allow only the owners' e-mails (free up to 50 people).`,
          href: "https://one.dash.cloudflare.com/",
          external: true,
        },
      ],
    },
    {
      title: "Database and cost",
      items: [
        {
          status: archive?.enabled ? "ok" : "todo",
          title: archive?.enabled ? "Answer archive is on" : "Answer archive is off",
          text: "Old answers move to R2 so the database stays small. Turn it on in Usage → Database.",
          href: `${base}/usage?tab=database`,
        },
        {
          status: autopilot?.settings.mode === "auto" ? "ok" : "todo",
          title: `Database autopilot: ${autopilot?.settings.mode ?? "unknown"}`,
          text: "“auto” resizes the database for exams by itself within your limits; “suggest” only advises.",
          href: `${base}/usage?tab=database`,
        },
        { status: "manual", title: "Neon spending alerts", text: "Neon console → Billing → set usage notifications (Neon has no hard cap, only alerts).", href: "https://console.neon.tech/", external: true },
        { status: "manual", title: "Cloudflare budget alert", text: "Cloudflare dashboard → Billing → Budget alerts (e.g. USD 25 and 50).", href: "https://dash.cloudflare.com/?to=/:account/billing", external: true },
        {
          status: "manual",
          title: "Load test before a big exam",
          text: "GitHub → Actions → “Load test”: try 20,000 and then 50,000 students on a throw-away copy. It costs a few dollars while it runs.",
          href: `${REPO}/actions/workflows/loadtest.yml`,
          external: true,
        },
      ],
    },
    {
      title: "Before a course is Pro",
      items: [
        {
          status: repo === "private" ? "ok" : repo === "public" ? "warn" : "manual",
          title: repo === "private" ? "The GitHub repository is private" : repo === "public" ? "The GitHub repository is public" : "Is the GitHub repository private?",
          text: repo === "private" ? "Lessons and answers can't be read there." : "The lessons and answers of the built-in courses are in it, open to everyone. Steps: docs/PRIVATE_REPO.md.",
          href: `${REPO}/settings`,
          external: true,
        },
      ],
    },
    {
      title: "Ads",
      items: [
        { status: ads?.enabled ? "ok" : "manual", title: ads?.enabled ? "Ads are on" : "Ads are off", text: "Turn on when you have campaigns or AdSense is approved.", href: `${base}/ads` },
        {
          status: ads?.adsenseClient ? "ok" : "manual",
          title: "Google AdSense",
          text: ads?.adsenseClient ? `Publisher id set; /ads.txt lists it.` : "Apply at adsense.google.com with nirdeshona.com, then enter the publisher id (ca-pub-…) in Ads.",
          href: `${base}/ads`,
        },
        { status: "manual", title: "Ad-free plan", text: "Give paid plans the “Ad-free” feature in Plans & limits if they should not see ads.", href: `${base}/plans` },
      ],
    },
    {
      title: "Search engines and content",
      items: [
        { status: "manual", title: "Google Search Console", text: "Add nirdeshona.com and submit /sitemap.xml.", href: "https://search.google.com/search-console", external: true },
        { status: "manual", title: "Legal and health pages", text: "Sections that need an expert's review show a disclaimer until reviewed — check them before launch.", href: `${base}/categories` },
      ],
    },
  ];

  const all = groups.flatMap((g) => g.items);
  const done = all.filter((i) => i.status === "ok").length;
  return (
    <>
      <AdminHeader title="Launch checklist" text={`${done} of ${all.length} ready. Green is checked live; grey items are done once in another dashboard.`} />
      <div className="flex flex-col gap-4">
        {groups.map((g) => (
          <Card key={g.title}>
            <h2 className="mb-2 font-semibold">{g.title}</h2>
            <ul className="divide-y divide-border">
              {g.items.map((i) => {
                const Ico = i.status === "ok" ? CheckCircle2 : i.status === "manual" ? CircleDashed : CircleAlert;
                const body = (
                  <>
                    <Ico className={cn("mt-0.5 size-5 shrink-0", i.status === "ok" ? "text-success" : i.status === "warn" ? "text-danger" : i.status === "todo" ? "text-warning" : "text-muted-foreground")} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{i.title}</span>
                      <span className="block text-sm text-muted-foreground">{i.text}</span>
                    </span>
                    {i.href && (i.external ? <ExternalLink className="mt-1 size-4 shrink-0 text-muted-foreground" /> : <span className="mt-0.5 shrink-0 text-sm font-semibold text-primary">Open</span>)}
                  </>
                );
                return (
                  <li key={i.title}>
                    {i.href ? (
                      i.external ? (
                        <a href={i.href} target="_blank" rel="noopener" className="flex items-start gap-3 py-3 hover:bg-muted/40">
                          {body}
                        </a>
                      ) : (
                        <Link href={i.href} className="flex items-start gap-3 py-3 hover:bg-muted/40">
                          {body}
                        </Link>
                      )
                    ) : (
                      <div className="flex items-start gap-3 py-3">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
