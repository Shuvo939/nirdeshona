"use client";

import { ChevronDown, ChevronRight, CircleHelp, Mail, MessageCircle } from "@/components/icons";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { TOPIC_ICON } from "@/app/[lang]/(help)/help/topic-icons";
import { openSathi } from "@/components/help/open-sathi";
import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type Topic = { key: string; title: string; pages: { href: string; title: string }[] };
type Labels = { menu: string; close: string; title: string; faq: string; ask: string; contact: string };

/**
 * The help centre's contents behind a list button at the far right of the header — the same menu
 * as the docs': full screen on the grey canvas, each topic a card with its articles, then the FAQ,
 * Sathi (opens the chat popup) and contact.
 */
export function HelpMobileMenu({ locale, topics, labels }: { locale: string; topics: Topic[]; labels: Labels }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "";
  const close = () => setOpen(false);
  const home = `/${locale}/help`;
  const row = (active: boolean) =>
    cn("flex items-center gap-2 rounded-xl px-3 py-2.5 text-[15px] leading-snug transition", active ? "bg-foreground/[0.07] font-semibold text-foreground" : "text-foreground/80 hover:bg-foreground/[0.04] hover:text-foreground");
  return (
    <div className="lg:hidden print:hidden">
      <button type="button" onClick={() => setOpen(true)} aria-label={labels.menu} title={labels.menu} aria-expanded={open} aria-haspopup="dialog" className={cn(HEADER_BTN, open && "bg-foreground text-background")}>
        <ListIcon className={HEADER_ICON} />
      </button>
      <Overlay open={open} onClose={close} side="full" title={labels.title} closeLabel={labels.close} hideFrom="lg" bodyClassName="bg-(--canvas)">
        <div className="mx-auto flex max-w-xl flex-col gap-3 px-3 pb-10 pt-3">
          <section className="rounded-2xl bg-card p-2 shadow-soft">
            <button
              type="button"
              onClick={() => {
                close();
                openSathi();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-foreground/[0.04]"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <MessageCircle className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1 text-[16px] font-bold">{labels.ask}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </button>
          </section>
          {topics.map((t) => {
            const I = TOPIC_ICON[t.key] ?? TOPIC_ICON.start!;
            return (
              <section key={t.key} className="rounded-2xl bg-card p-2 shadow-soft">
                <h3 className="flex items-center gap-3 px-2 py-1.5">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", I.tint)}>
                    <I.icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1 text-[16px] font-bold">{t.title}</span>
                </h3>
                <ul className="mt-1 flex flex-col">
                  {t.pages.map((p) => (
                    <li key={p.href}>
                      <Link href={p.href} onClick={close} aria-current={pathname === p.href ? "page" : undefined} className={row(pathname === p.href)}>
                        <span className="min-w-0 flex-1">{p.title}</span>
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <section className="flex flex-col rounded-2xl bg-card p-2 shadow-soft">
            <Link href={`${home}#faq`} onClick={close} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-[15px] font-semibold transition hover:bg-foreground/[0.04]">
              <span className="grid size-9 place-items-center rounded-full bg-muted">
                <CircleHelp className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">{labels.faq}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
            <Link href={`${home}#contact`} onClick={close} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-[15px] font-semibold transition hover:bg-foreground/[0.04]">
              <span className="grid size-9 place-items-center rounded-full bg-muted">
                <Mail className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">{labels.contact}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </section>
        </div>
      </Overlay>
    </div>
  );
}

/** The same list icon as the docs menu. */
function ListIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <circle cx="4" cy="6" r="1.9" />
      <circle cx="4" cy="12" r="1.9" />
      <circle cx="4" cy="18" r="1.9" />
      <rect x="8" y="4.3" width="14" height="3.4" rx="1.7" />
      <rect x="8" y="10.3" width="14" height="3.4" rx="1.7" />
      <rect x="8" y="16.3" width="14" height="3.4" rx="1.7" />
    </svg>
  );
}

/** The help centre's left column on computers: topics with their articles, like the docs' tree. */
export function HelpSidebar({ topics, labels }: { topics: Topic[]; labels: Labels }) {
  const pathname = usePathname() ?? "";
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  return (
    <aside className="nd-scroll-thin sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto py-6 pr-3 lg:block print:hidden">
      <nav aria-label={labels.title} className="flex flex-col gap-1 text-[15px]">
        <button
          type="button"
          onClick={() => openSathi()}
          className="mb-2 flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left font-semibold transition hover:bg-muted"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <MessageCircle className="size-4" />
          </span>
          <span className="min-w-0 flex-1 truncate">{labels.ask}</span>
        </button>
        {topics.map((t) => {
          const I = TOPIC_ICON[t.key] ?? TOPIC_ICON.start!;
          const open = !closed[t.key];
          return (
            <div key={t.key}>
              <button
                type="button"
                onClick={() => setClosed((c) => ({ ...c, [t.key]: open }))}
                aria-expanded={open}
                className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left font-semibold transition hover:bg-muted"
              >
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", I.tint)}>
                  <I.icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1 truncate">{t.title}</span>
                <ChevronDown className={cn("size-4 text-muted-foreground transition", !open && "-rotate-90")} />
              </button>
              {open && (
                <ul className="mb-1 ml-[1.35rem] mt-0.5 border-l border-border pl-2">
                  {t.pages.map((p) => {
                    const active = pathname === p.href;
                    return (
                      <li key={p.href}>
                        <Link
                          href={p.href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "-ml-[9px] block border-l-2 py-1.5 pl-3 pr-2 text-sm leading-snug transition",
                            active ? "border-foreground font-semibold text-foreground" : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                          )}
                        >
                          {p.title}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
        <div className="mt-3 flex flex-col gap-0.5 border-t border-border pt-3">
          <Link href={`/${pathname.split("/")[1] || "bn"}/help#faq`} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 font-semibold transition hover:bg-muted">
            <span className="grid size-7 place-items-center rounded-lg bg-muted"><CircleHelp className="size-4" /></span>
            {labels.faq}
          </Link>
          <Link href={`/${pathname.split("/")[1] || "bn"}/help#contact`} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 font-semibold transition hover:bg-muted">
            <span className="grid size-7 place-items-center rounded-lg bg-muted"><Mail className="size-4" /></span>
            {labels.contact}
          </Link>
        </div>
      </nav>
    </aside>
  );
}
