import { ArrowUpRight, BookOpen, Bug, ShieldCheck } from "@/components/icons";

import { site as siteConfig } from "@/config/site";
import Link from "@/components/ui/link";
import { ThemeMenu } from "@/components/theme/theme";

import type { AdminAccess } from "./admin-sections";

/**
 * Admin footer: who you are signed in as, the staff handbook and support links, the most-used
 * system pages for your role, and the way back to the public site. Quiet and small, like a console.
 */
export function AdminFooter({ base, lang, role, access }: { base: string; lang: string; role: string; access: AdminAccess }) {
  const links = [
    { href: `${siteConfig.url}/${lang}/docs`, label: "Staff handbook", icon: BookOpen, show: true },
    { href: `${base}/activity`, label: "Activity log", icon: ShieldCheck, show: access.owner },
    { href: `${base}/usage`, label: "Usage & billing", icon: null, show: access.owner },
    { href: `${base}/settings`, label: "Settings", icon: null, show: access.owner },
    { href: `${siteConfig.url}/${lang}/contact?topic=report`, label: "Report a problem", icon: Bug, show: true },
  ].filter((l) => l.show);
  return (
    <footer className="mt-auto border-t border-border bg-card/60 print:hidden">
      <div className="mx-auto flex max-w-[90rem] flex-col gap-4 px-4 py-5 text-sm text-muted-foreground xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-foreground">Nirdeshona Admin</span>
          <span aria-hidden>·</span>
          <span>
            Signed in as <span className="font-medium capitalize text-foreground">{role.replace("_", " ")}</span>
          </span>
          <span aria-hidden>·</span>
          <span>Times in Bangladesh time (UTC+6)</span>
        </div>
        <nav aria-label="Admin footer" className="flex flex-wrap items-center gap-x-1 gap-y-1">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 hover:bg-muted hover:text-foreground">
              {l.icon && <l.icon className="size-3.5" />}
              {l.label}
            </Link>
          ))}
          <Link href={`${siteConfig.url}/${lang}`} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-medium text-foreground hover:bg-muted">
            Back to site <ArrowUpRight className="size-3.5" />
          </Link>
          <ThemeMenu up labels={{ theme: "Theme", light: "Light", dark: "Dark", system: "System" }} />
        </nav>
      </div>
    </footer>
  );
}
