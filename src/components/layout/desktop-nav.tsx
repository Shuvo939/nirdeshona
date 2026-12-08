"use client";

import { ArrowRight, ChevronDown, ClipboardCheck, GraduationCap, PenLine } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { Icon } from "@/components/ui/icon";
import { tintOf } from "@/lib/content/tint";
import { cn } from "@/lib/utils";

export type NavItem = { slug: string; href: string; label: string; desc: string | null; icon: string | null; children: { href: string; label: string }[] };

type Labels = { topics: string; topicsLead: string; resources: string; resourcesLead: string; blog: string; courses: string; exams: string; allTopics: string };

type Menu = "topics" | "resources";

function Trigger({ menu, label, open, toggle }: { menu: Menu; label: string; open: Menu | null; toggle: (m: Menu) => void }) {
  return (
    <button type="button" aria-expanded={open === menu} aria-controls={`nav-${menu}`} onClick={() => toggle(menu)} className={cn(pill, open === menu && "bg-muted text-foreground")}>
      {label}
      <ChevronDown className={cn("size-3.5 opacity-60 transition", open === menu && "rotate-180")} />
    </button>
  );
}

const pill = "flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-[0.93rem] font-medium text-foreground/75 transition hover:bg-muted hover:text-foreground";

/**
 * Desktop menu (lg and up): five entries instead of one per section, so it fits a laptop.
 * "Topics" opens a full-width panel with every knowledge section and its categories; "Resources"
 * a smaller one. Opens on hover (with a short delay so passing over doesn't flash it), on click
 * or tap, and from the keyboard; closes on Escape, outside click and navigation.
 */
export function DesktopNav({ topics, resources, blogHref, coursesHref, examsHref, labels }: { topics: NavItem[]; resources: NavItem[]; blogHref: string | null; coursesHref: string; examsHref: string; labels: Labels }) {
  const [open, setOpen] = useState<Menu | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = useRef<HTMLElement>(null);
  const pathname = usePathname();

  // Close after navigating (client-side navigation keeps this component mounted).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(null);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Hover opens with a short delay (so passing over doesn't flash a panel) and closes a moment after
  // the pointer leaves; touch and pen use the click instead.
  const onEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const v = e.currentTarget.dataset.menu as Menu;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(v), open ? 0 : 120);
  };
  const onLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(null), 200);
  };
  const toggle = (v: Menu) => setOpen((o) => (o === v ? null : v));

  return (
    <nav ref={root} aria-label="main" className="hidden flex-1 items-center justify-center gap-0.5 lg:flex">
      <div data-menu="topics" onPointerEnter={onEnter} onPointerLeave={onLeave}>
        <Trigger menu="topics" label={labels.topics} open={open} toggle={toggle} />
        {open === "topics" && (
          <Panel id="nav-topics">
            <div className="mx-auto grid max-w-7xl gap-x-6 gap-y-8 px-6 py-7 lg:grid-cols-4">
              {topics.map((s) => (
                <div key={s.slug} className="min-w-0">
                  <Link href={s.href} className="group/s flex items-start gap-3 rounded-2xl p-2 -m-2 hover:bg-muted">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${tintOf(s.slug)}`}>
                      <Icon name={s.icon} section={s.slug} className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-brand-deep group-hover/s:text-primary">{s.label}</span>
                      {s.desc && <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">{s.desc}</span>}
                    </span>
                  </Link>
                  {s.children.length > 0 && (
                    <ul className="mt-3 flex flex-col border-l border-border pl-3">
                      {s.children.slice(0, 7).map((c) => (
                        <li key={c.href}>
                          <Link href={c.href} className="block rounded-lg px-2 py-1.5 text-[0.9rem] text-foreground/80 hover:bg-muted hover:text-primary">
                            {c.label}
                          </Link>
                        </li>
                      ))}
                      {s.children.length > 7 && (
                        <li>
                          <Link href={s.href} className="block px-2 py-1.5 text-sm font-semibold text-primary">
                            +{s.children.length - 7}
                          </Link>
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              ))}
            </div>
            <div className="border-t border-border bg-muted/40">
              <p className="mx-auto max-w-7xl px-6 py-3 text-sm text-muted-foreground">{labels.topicsLead}</p>
            </div>
          </Panel>
        )}
      </div>

      {blogHref && (
        <Link href={blogHref} className={pill}>
          <PenLine className="size-4" /> {labels.blog}
        </Link>
      )}

      {resources.length > 0 && (
        <div data-menu="resources" onPointerEnter={onEnter} onPointerLeave={onLeave}>
          <Trigger menu="resources" label={labels.resources} open={open} toggle={toggle} />
          {open === "resources" && (
            <Panel id="nav-resources">
              <div className="mx-auto grid max-w-4xl gap-4 px-6 py-6 sm:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
                {resources.map((s) => (
                  <Link key={s.slug} href={s.href} className="group/r flex items-start gap-3 rounded-2xl border border-border bg-card p-4 transition hover:shadow-soft">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${tintOf(s.slug)}`}>
                      <Icon name={s.icon} section={s.slug} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 font-semibold text-brand-deep group-hover/r:text-primary">
                        {s.label} <ArrowRight className="size-3.5 opacity-0 transition group-hover/r:translate-x-0.5 group-hover/r:opacity-100" />
                      </span>
                      {s.desc && <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{s.desc}</span>}
                    </span>
                  </Link>
                ))}
              </div>
              <div className="border-t border-border bg-muted/40">
                <p className="mx-auto max-w-4xl px-6 py-3 text-sm text-muted-foreground">{labels.resourcesLead}</p>
              </div>
            </Panel>
          )}
        </div>
      )}

      <Link href={coursesHref} className={pill}>
        <GraduationCap className="size-4" /> {labels.courses}
      </Link>
      <Link href={examsHref} className="ml-1 flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3.5 py-2 text-[0.95rem] font-semibold text-primary-foreground transition hover:opacity-90">
        <ClipboardCheck className="size-4" /> {labels.exams}
      </Link>
    </nav>
  );
}

/** Full-width panel hanging from the header (the sticky header is its containing block). */
function Panel({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div id={id} className="animate-menu-in absolute inset-x-0 top-full z-50 border-b border-border bg-card shadow-float">
      {children}
    </div>
  );
}
