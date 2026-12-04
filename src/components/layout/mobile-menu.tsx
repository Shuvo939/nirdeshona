"use client";

import { ChevronDown, ClipboardCheck, GraduationCap, LayoutDashboard, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { openSearch, SearchBar } from "@/components/search/search-dialog";
import { ThemeSegmented } from "@/components/theme/theme";
import { Icon } from "@/components/ui/icon";
import { useAccount } from "@/components/account/account-provider";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

import { BrandMark } from "./brand";
import { LangSegmented } from "./lang-switch";

export type DrawerSection = { href: string; label: string; icon: string | null; children: { href: string; label: string }[] };
type Labels = {
  menu: string;
  close: string;
  exams: string;
  courses: string;
  login: string;
  signup: string;
  theme: string;
  light: string;
  dark: string;
  system: string;
  language: string;
  search: string;
  dashboard: string;
  allTopics: string;
  brand: string;
};

const noop = () => () => {};

/*
 * Drawer menu for phones. Rendered into <body> through a portal: the header uses
 * backdrop-blur, and a backdrop-filter makes `position: fixed` children size to the
 * header instead of the screen — which hid the menu items.
 */
export function MobileMenu({
  locale,
  sections,
  examsHref,
  coursesHref,
  loginHref,
  signupHref,
  labels,
}: {
  locale: string;
  sections: DrawerSection[];
  examsHref: string;
  coursesHref: string;
  loginHref: string;
  signupHref: string;
  labels: Labels;
}) {
  const { user } = useAccount();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = usePathname();
  const mounted = useSyncExternalStore(noop, () => true, () => false);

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

  const show = () => {
    // Open the section the reader is in.
    setExpanded(sections.find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`))?.href ?? null);
    setOpen(true);
  };
  const close = () => setOpen(false);
  const tab = open ? 0 : -1;
  const isActive = (h: string) => pathname === h || pathname.startsWith(`${h}/`);

  const drawer = (
    <div className={cn("fixed inset-0 z-[60] xl:hidden", !open && "pointer-events-none")} role="dialog" aria-modal="true" aria-label={labels.menu} aria-hidden={!open}>
      <button
        type="button"
        aria-label={labels.close}
        tabIndex={tab}
        className={cn("absolute inset-0 bg-black/45 transition-opacity duration-200", open ? "opacity-100" : "opacity-0")}
        onClick={close}
      />
      <div
        className={cn(
          "absolute inset-y-0 left-0 flex h-dvh w-[86%] max-w-sm flex-col bg-card shadow-2xl transition-transform duration-250 ease-out",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link href={`/${locale}`} onClick={close} tabIndex={tab} className="flex items-center gap-2.5">
            <BrandMark className="size-8" />
            <span className="font-display text-xl text-brand-deep">{labels.brand}</span>
          </Link>
          <button type="button" onClick={close} aria-label={labels.close} tabIndex={tab} className="grid size-10 place-items-center rounded-full hover:bg-muted">
            <X className="size-5" />
          </button>
        </div>

        <div className="px-4 pt-4">
          <SearchBar
            placeholder={labels.search}
            onOpen={() => {
              close();
              // Let the drawer release the scroll lock before the dialog takes it.
              setTimeout(openSearch, 60);
            }}
          />
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-3">
          {sections.map((s) => {
            const exp = expanded === s.href;
            return (
              <div key={s.href} className={cn("rounded-2xl", exp && "bg-muted/60")}>
                <div className="flex items-center">
                  <Link
                    href={s.href}
                    onClick={close}
                    tabIndex={tab}
                    className={cn("flex flex-1 items-center gap-3 rounded-2xl px-3 py-3 text-base font-medium", isActive(s.href) ? "text-primary" : "text-foreground")}
                  >
                    <span className={cn("grid size-9 place-items-center rounded-xl", isActive(s.href) ? "bg-primary text-primary-foreground" : "bg-secondary text-primary")}>
                      <Icon name={s.icon} section={s.href.split("/").pop()} className="size-[1.1rem]" />
                    </span>
                    {s.label}
                  </Link>
                  {s.children.length > 0 && (
                    <button
                      type="button"
                      tabIndex={tab}
                      aria-expanded={exp}
                      aria-label={s.label}
                      onClick={() => setExpanded(exp ? null : s.href)}
                      className="mr-1 grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-card"
                    >
                      <ChevronDown className={cn("size-5 transition", exp && "rotate-180")} />
                    </button>
                  )}
                </div>
                {exp && (
                  <ul className="animate-menu-in flex flex-col gap-0.5 pb-2 pl-[3.6rem] pr-3">
                    {s.children.map((c) => (
                      <li key={c.href}>
                        <Link
                          href={c.href}
                          onClick={close}
                          tabIndex={tab}
                          className={cn("block rounded-xl px-3 py-2 text-[0.95rem]", isActive(c.href) ? "bg-card font-semibold text-primary" : "text-foreground/80 hover:bg-card")}
                        >
                          {c.label}
                        </Link>
                      </li>
                    ))}
                    <li>
                      <Link href={s.href} onClick={close} tabIndex={tab} className="block px-3 py-2 text-sm font-semibold text-primary">
                        {labels.allTopics} →
                      </Link>
                    </li>
                  </ul>
                )}
              </div>
            );
          })}

          <Link
            href={examsHref}
            onClick={close}
            tabIndex={tab}
            className="mt-1 flex items-center gap-3 rounded-2xl bg-secondary px-3 py-3 text-base font-semibold text-primary"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <ClipboardCheck className="size-[1.1rem]" />
            </span>
            {labels.exams}
          </Link>
          <Link
            href={coursesHref}
            onClick={close}
            tabIndex={tab}
            className={cn("flex items-center gap-3 rounded-2xl px-3 py-3 text-base font-medium", isActive(coursesHref) ? "text-primary" : "text-foreground")}
          >
            <span className="grid size-9 place-items-center rounded-xl bg-secondary text-primary">
              <GraduationCap className="size-[1.1rem]" />
            </span>
            {labels.courses}
          </Link>

          <div className="mt-3 flex flex-col gap-4 border-t border-border pt-4">
            <ThemeSegmented labels={{ theme: labels.theme, light: labels.light, dark: labels.dark, system: labels.system }} />
            <LangSegmented locale={locale} label={labels.language} />
          </div>
        </nav>

        <div className="shrink-0 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {user ? (
            <Link href={`/${locale}/dashboard`} onClick={close} tabIndex={tab} className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-2.5">
              <UserAvatar name={user.name} image={user.image} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{user.name}</span>
                <span className="flex items-center gap-1 text-sm text-primary">
                  <LayoutDashboard className="size-3.5" /> {labels.dashboard}
                </span>
              </span>
            </Link>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link href={loginHref} onClick={close} tabIndex={tab} className="rounded-full border border-border py-2.5 text-center font-semibold hover:border-primary hover:text-primary">
                {labels.login}
              </Link>
              <Link href={signupHref} onClick={close} tabIndex={tab} className="rounded-full bg-primary py-2.5 text-center font-semibold text-primary-foreground">
                {labels.signup}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button type="button" onClick={show} aria-label={labels.menu} aria-expanded={open} className="grid size-10 place-items-center rounded-full hover:bg-muted">
        <Menu className="size-6" />
      </button>
      {mounted && createPortal(drawer, document.body)}
    </>
  );
}
