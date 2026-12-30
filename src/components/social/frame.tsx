import { Bookmark, ClipboardCheck, GraduationCap, LayoutDashboard, School, Trophy } from "@/components/icons";
import type { ReactNode } from "react";

import { SideFooter, type SideFooterKind } from "@/components/layout/side-footer";
import Link from "@/components/ui/link";
import { SideColumn, SideRight, SideShell } from "@/components/ui/side-shell";
import { TINTS } from "@/lib/content/tint";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import type { SocialSpace } from "./nav";
import { SocialSideLinks } from "./social-tabs";
import { spaceText } from "./space-text";

const navItem = "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]";
const quiet = "flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground";

/**
 * Every page of the community and of the quotes (`space`): its menu (with `left` below it) in the full-height sidebar, the page
 * beside it with its own footer, `right` on wide screens. Phones see only the page, every card edge to
 * edge (globals.css); the site's bottom tab bar keeps its own space.
 */
export function CommunityFrame({ locale, space = "community", left, right, footer = space === "quotes" ? "article" : "community", plain, children, className }: { /** The page brings its own column (profiles: edge to edge on phones). */ plain?: boolean; locale: Locale; space?: SocialSpace; footer?: SideFooterKind; left?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  const t = getDict(locale);
  const S = t.social;
  const { name, tabs } = spaceText(locale, space);
  const menu = (
      <>
        <nav className="flex flex-col gap-0.5" aria-label={name}>
          <SocialSideLinks locale={locale} labels={tabs} space={space} chips={["tint-blue", "tint-green", "tint-rose", "tint-violet"]} />
          {/* The quotes keep what is saved in their own collections. */}
          {space === "community" && <Link href={href(locale, "/dashboard/saved")} className={navItem}>
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${TINTS[2]}`}>
              <Bookmark className="size-4" />
            </span>
            {S.saved}
          </Link>}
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
            <School className="size-4" /> {t.study.hub.title}
          </Link>
          <Link href={href(locale, "/leaderboard")} className={quiet}>
            <Trophy className="size-4" /> {S.leaderboard}
          </Link>
          <Link href={href(locale, "/dashboard")} className={quiet}>
            <LayoutDashboard className="size-4" /> {S.dashboard}
          </Link>
        </div>
      </>
  );
  const end = <SideFooter locale={locale} kind={footer} />;
  const page = plain ? children : <SideColumn className={className}>{children}</SideColumn>;
  return right ? (
    <SideShell sidebar={menu} label={name}>
      <SideRight right={right} footer={end}>{page}</SideRight>
    </SideShell>
  ) : (
    <SideShell sidebar={menu} label={name} footer={end}>{page}</SideShell>
  );
}
