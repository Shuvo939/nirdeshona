import { Bookmark, ClipboardCheck, GraduationCap, LayoutDashboard, NotebookPen, Trophy, Repeat } from "lucide-react";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import { TINTS } from "@/lib/content/tint";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

import { SocialSideLinks } from "./social-tabs";

const navItem = "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]";
const quiet = "flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground";

/**
 * Three columns for every community page: the community menu on the left (with `left` below it),
 * the page in the middle, `right` on wide screens. Phones see only the middle; the bottom tab bar
 * takes the menu's place, so the page leaves room for it.
 */
export function CommunityFrame({ locale, left, right, children, className }: { locale: Locale; left?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  const t = getDict(locale);
  const S = t.social;
  const year = formatNumber(new Date().getFullYear(), locale);
  return (
    <div
      className={cn(
        "feed-canvas mx-auto grid max-w-7xl items-start gap-6 px-4 pb-24 pt-4 sm:pt-6 md:pb-10 lg:grid-cols-[14.5rem_minmax(0,1fr)]",
        right && "xl:grid-cols-[14.5rem_minmax(0,1fr)_19rem]",
        className,
      )}
    >
      <aside aria-label="Sidebar" className="nd-scroll-thin sticky top-[5.5rem] hidden max-h-[calc(100dvh-6.5rem)] flex-col gap-4 overflow-y-auto pb-2 lg:flex">
        <nav className="flex flex-col gap-0.5" aria-label={S.name}>
          <SocialSideLinks locale={locale} labels={{ feed: S.feed, qa: S.qa, groups: S.groups, blog: S.blog }} chips={["tint-blue", "tint-violet", "tint-green", "tint-rose"]} />
          <Link href={href(locale, "/dashboard/saved")} className={navItem}>
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${TINTS[2]}`}>
              <Bookmark className="size-4" />
            </span>
            {S.saved}
          </Link>
          <Link href={href(locale, "/write")} className={navItem}>
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${TINTS[4]}`}>
              <NotebookPen className="size-4" />
            </span>
            {S.myWriting}
          </Link>
        </nav>
        {left}
        <div className="border-t border-border pt-3">
          <p className="mb-1 px-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{S.shortcuts}</p>
          <Link href={href(locale, "/courses")} className={quiet}>
            <GraduationCap className="size-4" /> {S.courses}
          </Link>
          <Link href={href(locale, "/exams")} className={quiet}>
            <ClipboardCheck className="size-4" /> {S.exams}
          </Link>
          <Link href={href(locale, "/study")} className={quiet}>
            <Repeat className="size-4" /> {t.study.title}
          </Link>
          <Link href={href(locale, "/leaderboard")} className={quiet}>
            <Trophy className="size-4" /> {S.leaderboard}
          </Link>
          <Link href={href(locale, "/dashboard")} className={quiet}>
            <LayoutDashboard className="size-4" /> {S.dashboard}
          </Link>
        </div>
        <p className="px-2.5 text-xs leading-relaxed text-muted-foreground">
          <Link href={href(locale, "/about")} className="hover:underline">{t.footer.about}</Link> ·{" "}
          <Link href={href(locale, "/pricing")} className="hover:underline">{t.footer.pricing}</Link> ·{" "}
          <Link href={href(locale, "/privacy")} className="hover:underline">{t.footer.privacyShort}</Link> ·{" "}
          <Link href={href(locale, "/terms")} className="hover:underline">{t.footer.termsShort}</Link> ·{" "}
          <Link href={href(locale, "/contact")} className="hover:underline">{t.footer.contact}</Link>
          <br />© {year} {t.brand}
        </p>
      </aside>

      <div className="mx-auto w-full min-w-0 max-w-2xl">{children}</div>

      {right && <aside aria-label="Related" className="nd-scroll-thin sticky top-[5.5rem] hidden max-h-[calc(100dvh-6.5rem)] flex-col gap-4 overflow-y-auto pb-2 xl:flex">{right}</aside>}
    </div>
  );
}
