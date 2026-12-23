"use client";

import { useAccount } from "@/components/account/account-provider";

import { BookOpenText, type LucideIcon, MessageCircleQuestion, PenLine } from "lucide-react";
import { usePathname } from "next/navigation";

import { CommunityIcon, FeedIcon } from "@/components/icons/nd-icons";
import Link from "@/components/ui/link";
import { cn, href } from "@/lib/utils";

import { SOCIAL_TABS, stripLocale, type SocialTabKey } from "./nav";

export const TAB_ICONS: Record<SocialTabKey, LucideIcon> = { feed: FeedIcon, qa: MessageCircleQuestion, groups: CommunityIcon, blog: BookOpenText };

type Labels = Record<SocialTabKey, string>;

function useActive(): SocialTabKey | null {
  const path = stripLocale(usePathname());
  return SOCIAL_TABS.find((t) => t.match(path))?.key ?? null;
}

/** Desktop: icon tabs in the middle of the community header, with an underline on the active one. */
export function SocialTabs({ locale, labels }: { locale: string; labels: Labels }) {
  const active = useActive();
  return (
    <nav aria-label={labels.feed} className="flex h-full items-stretch gap-1">
      {SOCIAL_TABS.map((t) => {
        const Ico = TAB_ICONS[t.key];
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={href(locale, t.href)}
            aria-current={on ? "page" : undefined}
            title={labels[t.key]}
            className={cn("group relative flex w-[5.5rem] items-center justify-center xl:w-28", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            <span className={cn("flex h-11 w-full items-center justify-center gap-2 rounded-xl transition", !on && "group-hover:bg-foreground/[0.05]")}>
              <Ico className="size-[22px]" strokeWidth={on ? 2.3 : 1.9} />
              <span className="hidden text-sm font-semibold xl:inline">{labels[t.key]}</span>
            </span>
            {on && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-foreground" />}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Phones, inside the community (not the blog): its sections as a slim row under the header — feed,
 * Q&A, groups and tutors; on the blog, its name and a write button. The bottom bar is the site's own (home · study · community · blog · messages).
 */
export function SocialSubnav({ locale, labels, tutors, write, inline = false }: { locale: string; labels: Labels; tutors: string; write?: string; inline?: boolean }) {
  const path = stripLocale(usePathname());
  // Only writers get the blog's Write (the blog isn't open to everyone).
  const writer = !!useAccount().user?.roles?.includes("writer");
  // On the community home the row sits under the composer (rendered there with `inline`), not in the header.
  if (path === "/community" && !inline) return null;
  // The blog: its name and a write button, so a phone visitor knows where they are.
  if (path === "/blog" || path.startsWith("/blog/"))
    return (
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-1.5 md:hidden">
        <Link href={href(locale, "/blog")} className="inline-flex items-center gap-1.5 text-[15px] font-bold">
          <BookOpenText className="size-[18px]" /> {labels.blog}
        </Link>
        {/* The blog home has its own Write in the page header (it opens the editor in place). */}
        {write && writer && path !== "/blog" && (
          <Link href={href(locale, "/dashboard/studio/writing")} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm font-semibold hover:bg-foreground/10">
            <PenLine className="size-4" /> {write}
          </Link>
        )}
      </div>
    );
  if (!path.startsWith("/community")) return null;
  const items = [...SOCIAL_TABS.filter((t) => t.key !== "blog").map((t) => ({ key: t.key as string, href: t.href, label: labels[t.key], on: t.match(path) })), { key: "tutors", href: "/community/tutors", label: tutors, on: path.startsWith("/community/tutors") }];
  return (
    <nav aria-label={labels.feed} data-header-subnav={inline ? undefined : ""} className={cn("no-scrollbar flex gap-1 overflow-x-auto md:hidden", inline ? "" : "border-t border-border px-3 py-1.5")}>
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

/** The side menu's community links, highlighted like the tabs. */
export function SocialSideLinks({ locale, labels, chips }: { locale: string; labels: Labels; chips: string[] }) {
  const active = useActive();
  return (
    <>
      {SOCIAL_TABS.map((t, i) => {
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

/** The section name beside the logo: "Blog" on the blog, "Community" elsewhere. */
export function SocialName({ locale, community, blog }: { locale: string; community: string; blog: string }) {
  const path = stripLocale(usePathname());
  const onBlog = path === "/blog" || path.startsWith("/blog/");
  return (
    <Link
      href={href(locale, onBlog ? "/blog" : "/community")}
      className="hidden h-7 translate-y-[2px] items-center border-l border-border pl-2.5 text-[13px] font-bold tracking-wide text-foreground/80 hover:text-foreground min-[360px]:flex"
    >
      {onBlog ? blog : community}
    </Link>
  );
}
