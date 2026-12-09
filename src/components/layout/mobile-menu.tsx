"use client";

import { ArrowUpRight, ChevronDown, ChevronRight, ClipboardCheck, Flag, GraduationCap, Info, LayoutDashboard, LifeBuoy, Mail, Menu, Repeat, ShieldCheck, Sparkles, UserRound, X } from "lucide-react";
import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import type React from "react";
import { createPortal } from "react-dom";

import { useAccount } from "@/components/account/account-provider";
import { openSearch, SearchBar } from "@/components/search/search-dialog";
import { Icon } from "@/components/ui/icon";
import { UserAvatar } from "@/components/ui/user-avatar";
import { profileHref } from "@/lib/profile/link";
import { cn } from "@/lib/utils";

import { BrandLogo } from "./brand";
import { GLYPHS, type LinkItem } from "./desktop-nav";

export type DrawerSection = { href: string; label: string; desc: string | null; icon: string | null; children: { href: string; label: string }[] };
type Labels = {
  /** Bottom line: privacy, terms and the copyright, on one line. */
  legal: { privacy: string; terms: string; copyright: string };
  menu: string;
  close: string;
  exams: string;
  courses: string;
  login: string;
  theme: string;
  light: string;
  dark: string;
  system: string;
  language: string;
  search: string;
  dashboard: string;
  profile: string;
  admin: string;
  brand: string;
  groups?: { articles: string; community: string; learn: string; resources: string; tools: string; allTools: string };
  study?: string;
  help?: string;
  helpDesc?: string;
  studyDesc?: string;
  shell: {
    tagline: string;
    homeDesc: string;
    coursesDesc: string;
    examsDesc: string;
    about: string;
    aboutDesc: string;
    contact: string;
    contactDesc: string;
    report: string;
    reportDesc: string;
    sections: string;
    more: string;
    readyTitle: string;
    readyText: string;
    getStarted: string;
    roles: Record<string, string>;
  };
};

const noop = () => () => {};

/*
 * Full-screen phone menu (web.nirdeshona.com style): list rows with icon tiles and a one-line
 * description, a "more" card, an account or sign-up card, then language and theme pills.
 * Rendered into <body>: the sticky header's backdrop-filter would otherwise trap a fixed child.
 */
export function MobileMenu({
  locale,
  sections,
  resources = [],
  feed = [],
  tools = [],
  loginHref,
  signupHref,
  labels,
  trigger,
}: {
  locale: string;
  sections: DrawerSection[];
  resources?: DrawerSection[];
  feed?: LinkItem[];
  tools?: LinkItem[];
  loginHref: string;
  signupHref: string;
  labels: Labels;
  /** Replaces the default menu button's look (class and content), e.g. a bottom-bar tab. */
  trigger?: { className: string; content: React.ReactNode };
}) {
  const { user } = useAccount();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = usePathname();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const L = labels.shell;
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
  const G = labels.groups;
  const toolTiles = tools.filter((f) => f.glyph !== "study");
  const isActive = (h: string) => pathname === h || pathname.startsWith(`${h}/`);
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

  const panel = (
    <div role="dialog" aria-modal="true" aria-label={labels.menu} className="animate-fade-in fixed inset-0 z-[70] flex h-dvh w-screen flex-col bg-background text-foreground lg:hidden">
      <header className="shrink-0 border-b border-border">
        <div className="flex h-16 items-center justify-between px-4">
          <Link href={base} onClick={close} className="flex items-center gap-3" aria-label={labels.brand}>
            <BrandLogo className="h-12 -translate-y-1" />
            {/* The wordmark sits low in the logo (the hand is above it): centre the divider and tagline on the letters. */}
            <span className="flex h-8 translate-y-[3px] items-center border-l border-border pl-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{L.tagline}</span>
          </Link>
          <button type="button" onClick={close} aria-label={labels.close} className="grid size-10 place-items-center rounded-xl border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95">
            <X className="size-5" />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-xl px-4 pb-10 pt-4">
          <SearchBar
            placeholder={labels.search}
            onOpen={() => {
              close();
              setTimeout(openSearch, 60);
            }}
          />

          <nav className="mt-4 flex flex-col gap-0.5" aria-label={labels.menu}>
            <Row href={base} icon={<Sparkles className="size-4" />} label={labels.brand} desc={L.homeDesc} active={pathname === base} onClick={close} />
            {G && <GroupTitle>{G.articles}</GroupTitle>}
            {sections.map(sectionRow)}
            {G && feed.length > 0 && <GroupTitle>{G.community}</GroupTitle>}
            {feed.map((f) => {
              const Glyph = GLYPHS[f.glyph];
              return <Row key={f.href} href={f.href} icon={<Glyph className="size-4" />} label={f.label} desc={f.desc} active={isActive(f.href)} onClick={close} />;
            })}
            {G && <GroupTitle>{G.learn}</GroupTitle>}
            <Row href={`${base}/courses`} icon={<GraduationCap className="size-4" />} label={labels.courses} desc={L.coursesDesc} active={isActive(`${base}/courses`)} onClick={close} />
            <Row href={`${base}/exams`} icon={<ClipboardCheck className="size-4" />} label={labels.exams} desc={L.examsDesc} active={isActive(`${base}/exams`)} onClick={close} />
            {labels.study && <Row href={`${base}/study`} icon={<Repeat className="size-4" />} label={labels.study} desc={labels.studyDesc ?? null} active={isActive(`${base}/study`)} onClick={close} />}
            {G && resources.length > 0 && <GroupTitle>{G.resources}</GroupTitle>}
            {resources.map(sectionRow)}
            {G && toolTiles.length > 0 && (
              <>
                <GroupTitle>{G.tools}</GroupTitle>
                <div className="grid grid-cols-2 gap-2 px-1">
                  {toolTiles.map((f) => {
                    const Glyph = GLYPHS[f.glyph];
                    return (
                      <Link key={f.href} href={f.href} onClick={close} className="flex items-center gap-2.5 rounded-2xl border border-border bg-card p-3 text-sm font-semibold leading-snug transition hover:bg-muted">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                          <Glyph className="size-4" />
                        </span>
                        <span className="min-w-0">{f.label}</span>
                      </Link>
                    );
                  })}
                </div>
                <Link href={`${base}/tools`} onClick={close} className="mx-1 mt-2 inline-flex items-center gap-1 px-2 py-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
                  {G.allTools} <ChevronRight className="size-4" />
                </Link>
              </>
            )}
          </nav>

          <section className="mt-7">
            <p className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{L.more}</p>
            <div className="overflow-hidden rounded-2xl border border-border bg-muted/40">
              {[
                { href: `${base}/about`, icon: Info, label: L.about, desc: L.aboutDesc },
                { href: `${base}/help`, icon: LifeBuoy, label: labels.help ?? L.contact, desc: labels.helpDesc ?? L.contactDesc },
                { href: `${base}/contact`, icon: Mail, label: L.contact, desc: L.contactDesc },
                { href: `${base}/contact?topic=report`, icon: Flag, label: L.report, desc: L.reportDesc },
              ].map((it, i, all) => (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={close}
                  className={cn("group flex items-center gap-3 px-4 py-3.5 transition hover:bg-card", i < all.length - 1 && "border-b border-border")}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-muted-foreground shadow-sm ring-1 ring-border transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <it.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{it.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{it.desc}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 transition group-hover:translate-x-0.5 group-hover:text-foreground" />
                </Link>
              ))}
            </div>
          </section>

          <section className="mt-7">
            {user ? (
              <div className="rounded-2xl border border-border bg-muted/50 p-4">
                <Link href={profileHref(locale, user)} onClick={close} className="flex items-center gap-3">
                  <UserAvatar name={user.name} image={user.image} className="size-11 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{user.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {user.username ? `@${user.username} · ` : ""}
                      {L.roles[user.actualRole ?? user.role] ?? user.role}
                    </p>
                  </div>
                  <ArrowUpRight className="size-4 text-muted-foreground" />
                </Link>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Link href={`${base}/dashboard`} onClick={close} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 text-xs font-semibold text-primary-foreground">
                    <LayoutDashboard className="size-3.5" /> {labels.dashboard}
                  </Link>
                  <Link href={`${base}/account`} onClick={close} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-card px-3 py-2.5 text-xs font-semibold ring-1 ring-border hover:bg-muted">
                    <UserRound className="size-3.5" /> {labels.profile}
                  </Link>
                  {user.teacher && (
                    <Link href={`${base}/admin`} onClick={close} className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-card px-3 py-2.5 text-xs font-semibold ring-1 ring-border hover:bg-muted">
                      <ShieldCheck className="size-3.5" /> {labels.admin} <ArrowUpRight className="size-3" />
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-2xl bg-neutral-950 p-5 text-white dark:bg-card dark:ring-1 dark:ring-border">
                <div aria-hidden className="orbit -right-16 -top-16 size-40 border-white/10" />
                <div className="relative flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">{L.readyTitle}</p>
                    <p className="mt-1 text-xs leading-5 text-neutral-400">{L.readyText}</p>
                  </div>
                  <Sparkles className="size-5 shrink-0 text-neutral-400" />
                </div>
                <div className="relative mt-4 grid grid-cols-2 gap-2">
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

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-border pt-5 text-xs text-muted-foreground">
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
        onClick={() => {
          setExpanded([...sections, ...resources].find((s) => isActive(s.href))?.href ?? null);
          setOpen(true);
        }}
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

function GroupTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-1 mt-5 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{children}</p>;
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
