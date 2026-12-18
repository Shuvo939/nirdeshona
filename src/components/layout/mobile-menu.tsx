"use client";

import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, ClipboardCheck, Flag, Info, LayoutDashboard, LifeBuoy, Mail, Menu, Search, ShieldCheck, SlidersHorizontal, UserRound, X, Sparkles } from "lucide-react";
import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import type React from "react";
import { createPortal } from "react-dom";

import { useAccount } from "@/components/account/account-provider";
import { SHORTCUT_DEST } from "@/components/account/catalog";
import { usePrefs } from "@/components/account/prefs-provider";
import { openSearch } from "@/components/search/search-dialog";
import { ThemePills } from "@/components/theme/theme";
import { Icon } from "@/components/ui/icon";
import { UserAvatar } from "@/components/ui/user-avatar";
import { profileHref } from "@/lib/profile/link";
import { cn } from "@/lib/utils";

import { AppMark } from "./brand";
import { GLYPH_TINT, GLYPHS, type LevelLink, type LinkItem } from "./desktop-nav";
import { LangPills } from "./lang-switch";

export type DrawerSection = { href: string; label: string; desc: string | null; icon: string | null; children: { href: string; label: string }[] };
export type MobileMenuLabels = {
  /** Bottom line: privacy, terms and the copyright, on one line. */
  legal: { privacy: string; terms: string; copyright: string };
  menu: string;
  close: string;
  login: string;
  theme: string;
  light: string;
  dark: string;
  system: string;
  language: string;
  search: string;
  customize: string;
  studio: string;
  work: string;
  memberRoles: Record<string, string>;
  items: Record<string, string>;
  dashboard: string;
  profile: string;
  admin: string;
  brand: string;
  help: string;
  helpDesc: string;
  x: {
    tabs: { learn: string; topics: string; community: string; more: string };
    startExam: string;
    learnLead: string;
    byLevel: string;
    resources: string;
    tools: string;
    allTools: string;
    help: string;
  };
  shell: {
    tagline: string;
    about: string;
    aboutDesc: string;
    contact: string;
    contactDesc: string;
    report: string;
    reportDesc: string;
    readyTitle: string;
    readyText: string;
    getStarted: string;
    roles: Record<string, string>;
  };
};

/** Everything the menu shows; headerKit builds it once for the site and the community headers. */
export type MobileMenuData = {
  locale: string;
  learn: LinkItem[];
  levels: LevelLink[];
  sections: DrawerSection[];
  resources: DrawerSection[];
  feed: LinkItem[];
  tools: LinkItem[];
  loginHref: string;
  signupHref: string;
  labels: MobileMenuLabels;
};

type Tab = "learn" | "topics" | "community" | "more";
const noop = () => () => {};

/*
 * Full-screen phone menu. Four tabs mirror the desktop mega menus (Learn & exams, Topics,
 * Community, Resources & tools), so each screen is short and nothing is more than two taps away.
 * Account (or sign-up) sits on top; help, language and theme at the bottom.
 * Rendered into <body>: the sticky header's backdrop-filter would otherwise trap a fixed child.
 */
export function MobileMenu({
  locale,
  learn,
  levels,
  sections,
  resources,
  feed,
  tools,
  loginHref,
  signupHref,
  labels,
  trigger,
}: MobileMenuData & {
  /** Replaces the default menu button's look (class and content), e.g. a bottom-bar tab. */
  trigger?: { className: string; content: React.ReactNode };
}) {
  const { user } = useAccount();
  const { prefs } = usePrefs();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("learn");
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = usePathname();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const L = labels.shell;
  const T = labels.x;
  const base = `/${locale}`;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = () => setOpen(false);
  const isActive = (h: string) => pathname === h || pathname.startsWith(`${h}/`);

  /** Open on the tab that holds the current page (a section page → Topics, the feed → Community…). */
  const openMenu = () => {
    const inSection = sections.find((s) => isActive(s.href));
    const t: Tab = inSection
      ? "topics"
      : feed.some((f) => isActive(f.href))
        ? "community"
        : [...resources.map((r) => r.href), ...tools.map((f) => f.href), `${base}/tools`].some(isActive)
          ? "more"
          : "learn";
    setTab(t);
    setExpanded(inSection?.href ?? null);
    setOpen(true);
  };

  const sectionRow = (s: DrawerSection) => {
    const exp = expanded === s.href;
    return (
      <div key={s.href} className={cn("rounded-2xl transition", exp && "bg-muted/60")}>
        <div className="flex items-center">
          <Row
            href={s.href}
            icon={<Icon name={s.icon} section={s.href.split("/").pop()} className="size-4" />}
            label={s.label}
            desc={s.desc}
            active={isActive(s.href)}
            onClick={close}
            chevron={s.children.length === 0}
            className="min-w-0 flex-1"
          />
          {s.children.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(exp ? null : s.href)}
              aria-expanded={exp}
              aria-label={s.label}
              className="mr-1 grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <ChevronDown className={cn("size-4 transition", exp && "rotate-180")} />
            </button>
          )}
        </div>
        {exp && (
          <div className="flex flex-wrap gap-1.5 px-3 pb-3 pl-[3.75rem]">
            {s.children.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                onClick={close}
                className={cn("rounded-full border px-3 py-1.5 text-sm transition", isActive(c.href) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}
              >
                {c.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

  const glyphRow = (f: LinkItem) => {
    const G = GLYPHS[f.glyph];
    return <Row key={f.href} href={f.href} icon={<G className="size-4" />} label={f.label} desc={f.desc} active={isActive(f.href)} onClick={close} />;
  };

  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: "learn", label: T.tabs.learn, show: true },
    { id: "topics", label: T.tabs.topics, show: sections.length > 0 },
    { id: "community", label: T.tabs.community, show: feed.length > 0 },
    { id: "more", label: T.tabs.more, show: resources.length + tools.length > 0 },
  ];

  const panel = (
    <div role="dialog" aria-modal="true" aria-label={labels.menu} className="animate-fade-in fixed inset-0 z-[70] flex h-dvh w-screen flex-col bg-background text-foreground lg:hidden">
      <header className="shrink-0 border-b border-border">
        <div className="flex h-16 items-center justify-between px-4">
          <Link href={base} onClick={close} className="flex items-center gap-3" aria-label={labels.brand}>
            <AppMark alt={labels.brand} />
            <span className="flex h-8 items-center border-l border-border pl-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{L.tagline}</span>
          </Link>
          <button type="button" onClick={close} aria-label={labels.close} className="grid size-10 place-items-center rounded-xl border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95">
            <X className="size-5" />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-xl px-4 pb-10 pt-4">
          {/* Search first: the quickest way to anything on the site. */}
          <button
            type="button"
            onClick={() => {
              close();
              setTimeout(openSearch, 50);
            }}
            className="mb-3 flex h-12 w-full items-center gap-3 rounded-2xl bg-muted/70 px-4 text-left text-[15px] text-muted-foreground transition hover:bg-muted"
          >
            <Search className="size-[18px] shrink-0" /> {labels.search}
          </button>
          {/* Account next: the things a member came for are one tap away. */}
          <section>
            {user ? (
              <div className="rounded-2xl bg-muted/60 p-3">
                <Link href={profileHref(locale, user)} onClick={close} className="flex items-center gap-3 rounded-xl p-1">
                  <UserAvatar name={user.name} image={user.image} className="size-10 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{user.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {user.username ? `@${user.username} · ` : ""}
                      {[
                        ...((user.actualRole ?? user.role) !== "student" || !user.roles?.length ? [L.roles[user.actualRole ?? user.role] ?? user.role] : []),
                        ...(user.roles ?? []).filter((r) => !(r === "teacher" && (user.actualRole ?? user.role) === "teacher")).map((r) => labels.memberRoles[r] ?? r),
                      ].join(" · ")}
                    </p>
                  </div>
                  <ArrowUpRight className="size-4 text-muted-foreground" />
                </Link>
                <div className={cn("mt-2 grid gap-2", 3 + (user.teacher ? 1 : 0) + (user.roles?.length ? 1 : 0) + (staffish(user.role) ? 1 : 0) === 4 ? "grid-cols-2" : "grid-cols-3")}>
                  <Link href={`${base}/dashboard`} onClick={close} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-2 py-2.5 text-xs font-semibold text-primary-foreground">
                    <LayoutDashboard className="size-3.5" /> {labels.dashboard}
                  </Link>
                  <Link href={`${base}/account`} onClick={close} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-card px-2 py-2.5 text-xs font-semibold ring-1 ring-border hover:bg-muted">
                    <UserRound className="size-3.5" /> {labels.profile}
                  </Link>
                  <Link href={`${base}/dashboard/customize`} onClick={close} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-card px-2 py-2.5 text-xs font-semibold ring-1 ring-border hover:bg-muted">
                    <SlidersHorizontal className="size-3.5" /> {labels.customize}
                  </Link>
                  {staffish(user.role) && (
                    <Link href={`${base}/dashboard/work`} onClick={close} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-card px-2 py-2.5 text-xs font-semibold ring-1 ring-border hover:bg-muted">
                      <ClipboardCheck className="size-3.5" /> {labels.work}
                    </Link>
                  )}
                  {!!user.roles?.length && (
                    <Link href={`${base}/dashboard/studio`} onClick={close} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-card px-2 py-2.5 text-xs font-semibold ring-1 ring-border hover:bg-muted">
                      <Sparkles className="size-3.5" /> {labels.studio}
                    </Link>
                  )}
                  {user.teacher && (
                    <Link href={`${base}/admin`} onClick={close} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-card px-2 py-2.5 text-xs font-semibold ring-1 ring-border hover:bg-muted">
                      <ShieldCheck className="size-3.5" /> {labels.admin}
                    </Link>
                  )}
                </div>
                {/* Their own shortcuts (Customise), as a row of icons. */}
                {prefs.shortcuts.length > 0 && (
                  <ul className="no-scrollbar -mx-1 mt-3 flex gap-1 overflow-x-auto px-1">
                    {prefs.shortcuts.map((k) => {
                      const D = SHORTCUT_DEST[k];
                      return (
                        <li key={k} className="shrink-0">
                          <Link href={`${base}${D.to}`} onClick={close} className="flex w-[4.25rem] flex-col items-center gap-1 rounded-xl py-1.5 text-center text-[10.5px] font-semibold leading-tight hover:bg-card">
                            <span className="grid size-9 place-items-center rounded-xl bg-card ring-1 ring-border">
                              <D.icon className="size-4" />
                            </span>
                            <span className="line-clamp-2">{labels.items[k] ?? k}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-2xl bg-neutral-950 p-4 text-white dark:bg-card dark:ring-1 dark:ring-border">
                <div aria-hidden className="orbit -right-16 -top-16 size-40 border-white/10" />
                <p className="relative text-sm font-semibold">{L.readyTitle}</p>
                <p className="relative mt-1 text-xs leading-5 text-neutral-400">{L.readyText}</p>
                <div className="relative mt-3 grid grid-cols-2 gap-2">
                  <Link href={loginHref} onClick={close} className="rounded-xl border border-white/15 px-3 py-2.5 text-center text-sm font-medium transition hover:bg-white/10">
                    {labels.login}
                  </Link>
                  <Link href={signupHref} onClick={close} className="rounded-xl bg-white px-3 py-2.5 text-center text-sm font-semibold text-black transition hover:bg-neutral-100">
                    {L.getStarted}
                  </Link>
                </div>
              </div>
            )}
          </section>

          {/* The four areas of the site, one tab each (like the desktop mega menus). */}
          <div role="tablist" aria-label={labels.menu} className="sticky top-0 z-10 -mx-4 mt-4 bg-background/95 px-4 py-2 backdrop-blur">
            <div className="grid grid-cols-4 gap-1 rounded-2xl bg-muted/70 p-1">
              {tabs
                .filter((t) => t.show)
                .map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    id={`mm-tab-${t.id}`}
                    aria-selected={tab === t.id}
                    aria-controls="mm-panel"
                    onClick={() => setTab(t.id)}
                    className={cn("rounded-xl px-1 py-2 text-[13px] font-semibold transition", tab === t.id ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
                  >
                    {t.label}
                  </button>
                ))}
            </div>
          </div>

          <nav id="mm-panel" role="tabpanel" aria-labelledby={`mm-tab-${tab}`} className="mt-2 flex flex-col gap-0.5">
            {tab === "learn" && (
              <>
                <Link href={`${base}/exams`} onClick={close} className="group relative mb-2 flex items-center gap-3 overflow-hidden rounded-2xl bg-primary p-4 text-primary-foreground">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-foreground/10">
                    <ClipboardCheck className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{T.startExam}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs leading-5 opacity-70">{T.learnLead}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 transition group-hover:translate-x-0.5" />
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  {learn.map((f) => {
                    const G = GLYPHS[f.glyph];
                    return (
                      <Link
                        key={f.href}
                        href={f.href}
                        onClick={close}
                        aria-current={isActive(f.href) ? "page" : undefined}
                        className={cn("flex min-h-[4.5rem] flex-col justify-between gap-2 rounded-2xl border bg-card p-3 transition hover:bg-muted", isActive(f.href) ? "border-foreground/40" : "border-border")}
                      >
                        <span className={cn("grid size-8 place-items-center rounded-lg", GLYPH_TINT[f.glyph])}>
                          <G className="size-4" />
                        </span>
                        <span className="text-sm font-semibold leading-snug">{f.label}</span>
                      </Link>
                    );
                  })}
                </div>
                {levels.length > 0 && (
                  <>
                    <GroupTitle>{T.byLevel}</GroupTitle>
                    <div className="flex flex-wrap gap-1.5 px-1">
                      {levels.map((l) => (
                        <Link key={l.href} href={l.href} onClick={close} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium transition hover:bg-muted">
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {tab === "topics" && sections.map(sectionRow)}

            {tab === "community" && feed.map(glyphRow)}

            {tab === "more" && (
              <>
                {resources.length > 0 && <GroupTitle first>{T.resources}</GroupTitle>}
                {resources.map(sectionRow)}
                {tools.length > 0 && (
                  <>
                    <GroupTitle first={resources.length === 0}>{T.tools}</GroupTitle>
                    <div className="grid grid-cols-2 gap-2 px-1">
                      {tools.map((f) => {
                        const G = GLYPHS[f.glyph];
                        return (
                          <Link key={f.href} href={f.href} onClick={close} className="flex items-center gap-2.5 rounded-2xl border border-border bg-card p-3 text-sm font-semibold leading-snug transition hover:bg-muted">
                            <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", GLYPH_TINT[f.glyph])}>
                              <G className="size-4" />
                            </span>
                            <span className="min-w-0">{f.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                    <Link href={`${base}/tools`} onClick={close} className="mx-1 mt-2 inline-flex items-center gap-1 px-2 py-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
                      {T.allTools} <ChevronRight className="size-4" />
                    </Link>
                  </>
                )}
              </>
            )}
          </nav>

          <section className="mt-7">
            <p className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{T.help}</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { href: `${base}/help`, icon: LifeBuoy, label: labels.help },
                { href: `${base}/contact`, icon: Mail, label: L.contact },
                { href: `${base}/about`, icon: Info, label: L.about },
                { href: `${base}/contact?topic=report`, icon: Flag, label: L.report },
              ].map((it) => (
                <Link key={it.href} href={it.href} onClick={close} className="flex items-center gap-2.5 rounded-2xl bg-muted/60 px-3 py-3 text-sm font-semibold transition hover:bg-muted">
                  <it.icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0">{it.label}</span>
                </Link>
              ))}
            </div>
          </section>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <LangPills locale={locale} label={labels.language} />
            <ThemePills labels={{ theme: labels.theme, light: labels.light, dark: labels.dark, system: labels.system }} />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-border pt-5 text-xs text-muted-foreground">
            <Link href={`${base}/privacy`} onClick={close} className="hover:text-foreground">
              {labels.legal.privacy}
            </Link>
            <span aria-hidden>·</span>
            <Link href={`${base}/terms`} onClick={close} className="hover:text-foreground">
              {labels.legal.terms}
            </Link>
            <span aria-hidden>·</span>
            <span>{labels.legal.copyright}</span>
          </div>
          <div className="h-4" />
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={openMenu}
        aria-label={labels.menu}
        aria-expanded={open}
        className={trigger?.className ?? "grid size-10 place-items-center rounded-xl border border-border bg-card text-foreground/80 shadow-sm transition hover:bg-muted active:scale-95"}
      >
        {trigger?.content ?? <Menu className="size-[19px]" />}
      </button>
      {mounted && open && createPortal(panel, document.body)}
    </>
  );
}

function GroupTitle({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return <p className={cn("mb-1 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground", first ? "mt-1" : "mt-5")}>{children}</p>;
}

function Row({
  href,
  icon,
  label,
  desc,
  active,
  onClick,
  chevron = true,
  className,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  desc: string | null;
  active: boolean;
  onClick: () => void;
  chevron?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} onClick={onClick} aria-current={active ? "page" : undefined} className={cn("group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-muted", className)}>
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl transition",
          active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground group-hover:bg-primary group-hover:text-primary-foreground",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        {desc && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{desc}</span>}
      </span>
      {chevron && <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 transition group-hover:translate-x-0.5 group-hover:text-foreground" />}
    </Link>
  );
}

const staffish = (role: string) => ["teacher", "editor", "admin", "super_admin"].includes(role);
