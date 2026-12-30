"use client";

import { TAB_DEST } from "@/components/account/catalog";


import { BookOpenText, CalcIcon, CvStudioIcon, DailyIcon, FolderOpen, LayoutGrid, LettersStudioIcon, PdfStudioIcon, PhotoStudioIcon, Quote, ResultsIcon, Sparkles, TextStudioIcon, UsersRound, type LucideIcon } from "@/components/icons";
import { usePathname } from "next/navigation";

import { CommunityIcon, FeedIcon } from "@/components/icons/nd-icons";
import Link from "@/components/ui/link";
import { cn, href } from "@/lib/utils";

import { activeTab, SPACES, stripLocale, type SocialSpace, type SocialTabKey, type TabLabels } from "./nav";

export const TAB_ICONS: Record<SocialTabKey, LucideIcon> = { feed: FeedIcon, groups: CommunityIcon, blog: BookOpenText, quotesHome: Sparkles, quotesAll: Quote, quoteAuthors: UsersRound, quoteSets: FolderOpen, toolsHome: LayoutGrid, cv: CvStudioIcon, photo: PhotoStudioIcon, pdf: PdfStudioIcon, letters: LettersStudioIcon, results: ResultsIcon, text: TextStudioIcon, calc: CalcIcon, daily: DailyIcon };

type Labels = TabLabels;

const useActive = (space: SocialSpace) => activeTab(space, stripLocale(usePathname()));

/** Desktop: icon tabs in the middle of the header, with an underline on the active one. */
export function SocialTabs({ locale, labels, name, space = "community" }: { locale: string; labels: Labels; name: string; space?: SocialSpace }) {
  const active = useActive(space);
  return (
    <nav aria-label={name} className="flex h-full items-stretch gap-1">
      {SPACES[space].shown.map((t) => {
        const Ico = TAB_ICONS[t.key];
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={href(locale, t.href)}
            aria-current={on ? "page" : undefined}
            title={labels[t.key]}
            className={cn("group relative flex w-14 items-center justify-center lg:w-[5.5rem] xl:w-auto xl:min-w-28", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            <span className={cn("flex h-11 w-full items-center justify-center gap-2 rounded-xl transition", !on && "group-hover:bg-foreground/[0.05]")}>
              <Ico className="size-[22px]" strokeWidth={on ? 2.3 : 1.9} />
              <span className="hidden whitespace-nowrap text-sm font-semibold xl:inline">{labels[t.key]}</span>
            </span>
            {on && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-foreground" />}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Phones, on the community's own lists (home, groups, the blog and its topics): the sections as a slim
 * row under the header; a single post or article has none. The bottom bar is the site's own.
 */
export function SocialSubnav({ locale, labels, name, space = "community", inline = false }: { locale: string; labels: Labels; name: string; space?: SocialSpace; inline?: boolean }) {
  const path = stripLocale(usePathname());
  // On the community home the row sits under the composer (rendered there with `inline`), not in the header.
  if (path === "/community" && !inline) return null;
  if (!path.startsWith("/community") && path.split("/").length > 3) return null;
  const active = activeTab(space, path);
  const items = (SPACES[space].row ?? SPACES[space].shown).map((t) => ({ key: t.key, href: t.href, label: labels[t.key], on: t.key === active }));
  return (
    <nav aria-label={name} data-header-subnav={inline ? undefined : ""} className={cn("no-scrollbar flex gap-1 overflow-x-auto md:hidden", inline ? "" : "border-t border-border px-3 py-1.5")}>
      {items.map((x) => (
        <Link
          key={x.key}
          href={href(locale, x.href)}
          aria-current={x.on ? "page" : undefined}
          className={cn("inline-flex h-8 shrink-0 items-center rounded-full px-3.5 text-sm font-semibold transition", x.on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
        >
          {x.label}
        </Link>
      ))}
    </nav>
  );
}

/** The side menu's own links, highlighted like the tabs. */
export function SocialSideLinks({ locale, labels, chips, space = "community" }: { locale: string; labels: Labels; chips: string[]; space?: SocialSpace }) {
  const active = useActive(space);
  return (
    <>
      {SPACES[space].shown.map((t, i) => {
        const Ico = TAB_ICONS[t.key];
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={href(locale, t.href)}
            aria-current={on ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]", on && "bg-foreground/[0.06] font-semibold")}
          >
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", chips[i % chips.length])}>
              <Ico className="size-4" />
            </span>
            {labels[t.key]}
          </Link>
        );
      })}
    </>
  );
}

/** The section name beside the logo: one name for the groups and the blog, another for the quotes. */
export function SocialName({ locale, name, space = "community" }: { locale: string; name: string; space?: SocialSpace }) {
  return (
    <Link href={href(locale, SPACES[space].home)} className="hidden h-7 translate-y-[2px] items-center border-l border-border pl-2.5 text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground min-[360px]:flex">
      {name}
    </Link>
  );
}

/** The main site's header on study pages: "Study" beside the logo, like Community and Blog (phones). */
export function StudyName({ locale, label }: { locale: string; label: string }) {
  const path = stripLocale(usePathname());
  if (!TAB_DEST.study.match!(path)) return null;
  return (
    <Link
      href={href(locale, TAB_DEST.study.to)}
      className="member-only hidden h-7 translate-y-[2px] items-center border-l border-border pl-2.5 text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground min-[360px]:flex lg:hidden"
    >
      {label}
    </Link>
  );
}
