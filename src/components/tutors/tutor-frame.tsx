import { ClipboardList, MessageCircle, NotebookPen, Search, SquarePen, UserRoundPlus } from "lucide-react";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export type TutorArea = "tutors" | "tuition" | "post" | "mine" | "messages" | "join";

const navItem = "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]";

/**
 * Ni Tutor pages share the blog's three columns: the Ni Tutor menu (with `left`, e.g. filters, below
 * it) on the left, the page in the middle, `right` on wide screens. No page header; phones get the
 * menu as a row of chips above the page.
 */
export function TutorFrame({ locale, active, left, right, children }: { locale: Locale; active: TutorArea; left?: ReactNode; right?: ReactNode; children: ReactNode }) {
  const t = getDict(locale);
  const items: { key: TutorArea; href: string; label: string; icon: typeof Search; tint: string }[] = [
    { key: "tutors", href: "/tutors", label: t.tutors.findTutors, icon: Search, tint: "tint-teal" },
    { key: "tuition", href: "/tuition", label: t.tuition.title, icon: NotebookPen, tint: "tint-amber" },
    { key: "post", href: "/tuition/new", label: t.tuition.post, icon: SquarePen, tint: "tint-rose" },
    { key: "mine", href: "/tuition/mine", label: t.tuition.mine, icon: ClipboardList, tint: "tint-blue" },
    { key: "messages", href: "/messages", label: t.messages.title, icon: MessageCircle, tint: "tint-violet" },
    { key: "join", href: "/tutors/join", label: t.tutors.become, icon: UserRoundPlus, tint: "tint-green" },
  ];
  const year = formatNumber(new Date().getFullYear(), locale);
  return (
    <div
      className={cn(
        "feed-canvas mx-auto grid max-w-7xl items-start gap-6 px-4 pb-24 pt-4 sm:pt-6 md:pb-10 lg:grid-cols-[15.5rem_minmax(0,1fr)]",
        right && "xl:grid-cols-[15.5rem_minmax(0,1fr)_19rem]",
      )}
    >
      <aside aria-label="Sidebar" className="nd-scroll-thin sticky top-[5.5rem] hidden max-h-[calc(100dvh-6.5rem)] flex-col gap-4 overflow-y-auto pb-2 lg:flex">
        <nav className="flex flex-col gap-0.5" aria-label={t.tutors.title}>
          <p className="mb-1 px-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t.tutors.title}</p>
          {items.map((it) => (
            <Link key={it.key} href={href(locale, it.href)} aria-current={active === it.key ? "page" : undefined} className={cn(navItem, active === it.key && "bg-foreground/[0.06] font-semibold")}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${it.tint}`}>
                <it.icon className="size-4" />
              </span>
              {it.label}
            </Link>
          ))}
        </nav>
        {left}
        <p className="px-2.5 text-xs leading-relaxed text-muted-foreground">
          <Link href={href(locale, "/about")} className="hover:underline">{t.footer.about}</Link> ·{" "}
          <Link href={href(locale, "/privacy")} className="hover:underline">{t.footer.privacyShort}</Link> ·{" "}
          <Link href={href(locale, "/terms")} className="hover:underline">{t.footer.termsShort}</Link> ·{" "}
          <Link href={href(locale, "/contact")} className="hover:underline">{t.footer.contact}</Link>
          <br />© {year} {t.brand}
        </p>
      </aside>

      <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-4">
        <nav className="-mx-4 flex gap-2 overflow-x-auto pl-4 pr-7 pb-1 [mask-image:linear-gradient(90deg,#000_calc(100%-24px),transparent)] [scrollbar-width:none] lg:hidden" aria-label={t.tutors.title}>
          {items
            .filter((it) => it.key !== "join")
            .map((it) => (
              <Link
                key={it.key}
                href={href(locale, it.href)}
                aria-current={active === it.key ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition",
                  active === it.key ? "bg-foreground text-background" : "bg-card text-foreground shadow-soft hover:bg-muted",
                )}
              >
                <it.icon className="size-4" />
                {it.label}
              </Link>
            ))}
        </nav>
        {children}
      </div>

      {right && <aside aria-label="Related" className="nd-scroll-thin sticky top-[5.5rem] hidden max-h-[calc(100dvh-6.5rem)] flex-col gap-4 overflow-y-auto pb-2 xl:flex">{right}</aside>}
    </div>
  );
}
