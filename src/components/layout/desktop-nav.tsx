"use client";

import {
  ArrowRight,
  BookOpenText,
  Building2,
  Calculator,
  ChartNoAxesColumn,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FileUser,
  GraduationCap,
  House,
  ImageDown,
  Keyboard,
  KeyRound,
  MailOpen,
  MessageCircleQuestion,
  NotebookPen,
  PenLine,
  Repeat,
  School,
  Target,
  Timer,
  Trophy,
  Megaphone,
  UsersRound,
  type LucideIcon,
} from "@/components/icons";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { Icon } from "@/components/ui/icon";
import { tintOf } from "@/lib/content/tint";
import { cn } from "@/lib/utils";

export type NavItem = { slug: string; href: string; label: string; desc: string | null; icon: string | null; children: { href: string; label: string }[] };

/** A plain menu link (learn, feed, tools) with a glyph from GLYPHS. */
export type LinkItem = { href: string; label: string; desc: string | null; glyph: Glyph };
/** An exam level shortcut (SSC, HSC, admission, job…) → /exams?level=. */
export type LevelLink = { href: string; label: string };

export const GLYPHS = {
  home: House,
  posts: BookOpenText,
  qa: MessageCircleQuestion,
  groups: UsersRound,
  write: PenLine,
  gpa: Calculator,
  cgpa: GraduationCap,
  words: FileText,
  clock: Timer,
  typing: Keyboard,
  resizer: ImageDown,
  cv: FileUser,
  letter: MailOpen,
  study: Repeat,
  tutor: School,
  tuition: NotebookPen,
  exam: ClipboardCheck,
  practice: Target,
  join: KeyRound,
  course: GraduationCap,
  leaderboard: Trophy,
  circular: Megaphone,
  institution: Building2,
  results: ChartNoAxesColumn,
} satisfies Record<string, LucideIcon>;
export type Glyph = keyof typeof GLYPHS;
export const GLYPH_TINT: Record<Glyph, string> = {
  home: "tint-blue",
  posts: "tint-rose",
  qa: "tint-violet",
  groups: "tint-green",
  write: "tint-amber",
  gpa: "tint-blue",
  cgpa: "tint-violet",
  words: "tint-teal",
  clock: "tint-amber",
  typing: "tint-rose",
  resizer: "tint-teal",
  cv: "tint-blue",
  letter: "tint-violet",
  study: "tint-green",
  tutor: "tint-teal",
  tuition: "tint-amber",
  exam: "tint-blue",
  practice: "tint-rose",
  join: "tint-amber",
  course: "tint-violet",
  leaderboard: "tint-amber",
  circular: "tint-rose",
  institution: "tint-teal",
  results: "tint-green",
};

export type DesktopLabels = {
  learn: string;
  learnLead: string;
  byLevel: string;
  topics: string;
  topicsLead: string;
  community: string;
  feedLead: string;
  more: string;
  moreLead: string;
  resources: string;
  tools: string;
  allTools: string;
  allExams: string;
  startExam: string;
};

type Menu = "learn" | "topics" | "community" | "more";

const pill = "flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 xl:px-3 text-[0.93rem] font-medium text-foreground/75 transition hover:bg-muted hover:text-foreground";

function Trigger({ menu, label, open, toggle, tour }: { menu: Menu; label: string; open: Menu | null; toggle: (m: Menu) => void; tour?: string }) {
  return (
    <button type="button" data-tour={tour ?? menu} aria-expanded={open === menu} aria-controls={`nav-${menu}`} onClick={() => toggle(menu)} className={cn(pill, open === menu && "bg-muted text-foreground")}>
      {label}
      <ChevronDown className={cn("size-3.5 opacity-60 transition", open === menu && "rotate-180")} />
    </button>
  );
}

/**
 * Desktop menu (lg and up): four mega menus that mirror the phone menu's tabs —
 * Learn & exams (the product), Topics (knowledge sections), Community, Resources & tools —
 * plus the "Take an exam" button. Opens on hover (after a short delay, so passing over doesn't
 * flash a panel), on click or tap, and from the keyboard; closes on Escape, outside click and navigation.
 */
export function DesktopNav({
  learn,
  levels,
  topics,
  resources,
  feed,
  tools,
  toolsHref,
  examsHref,
  labels,
}: {
  learn: LinkItem[];
  levels: LevelLink[];
  topics: NavItem[];
  resources: NavItem[];
  feed: LinkItem[];
  tools: LinkItem[];
  toolsHref: string;
  examsHref: string;
  labels: DesktopLabels;
}) {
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
  const glyphCard = (i: LinkItem) => ({ ...i, icon: <GlyphIcon name={i.glyph} />, tint: GLYPH_TINT[i.glyph] });

  return (
    <nav ref={root} aria-label="main" className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex">
      <div data-menu="learn" onPointerEnter={onEnter} onPointerLeave={onLeave}>
        <Trigger menu="learn" label={labels.learn} open={open} toggle={toggle} />
        {open === "learn" && (
          <Panel id="nav-learn">
            <div className="mx-auto grid max-w-7xl gap-8 px-6 py-7 lg:grid-cols-[1fr_19rem]">
              <ul className="grid content-start gap-1 sm:grid-cols-2">
                {learn.map((i) => (
                  <li key={`${i.href} ${i.label}`}>
                    <RowLink {...glyphCard(i)} />
                  </li>
                ))}
              </ul>
              <aside className="flex flex-col gap-4">
                {levels.length > 0 && (
                  <div>
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{labels.byLevel}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {levels.map((l) => (
                        <Link key={`${l.href} ${l.label}`} href={l.href} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium transition hover:border-foreground/30 hover:bg-muted">
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                <Link href={examsHref} className="group/c relative mt-auto overflow-hidden rounded-2xl bg-neutral-950 p-5 text-white dark:bg-muted">
                  <div aria-hidden className="orbit -right-12 -top-12 size-32 border-white/10" />
                  <ClipboardCheck className="relative size-6 text-neutral-400" />
                  <p className="relative mt-3 font-semibold">{labels.startExam}</p>
                  <p className="relative mt-1 text-sm leading-relaxed text-neutral-400">{labels.learnLead}</p>
                  <span className="relative mt-3 inline-flex items-center gap-1 text-sm font-semibold">
                    {labels.allExams} <ArrowRight className="size-3.5 transition group-hover/c:translate-x-0.5" />
                  </span>
                </Link>
              </aside>
            </div>
          </Panel>
        )}
      </div>

      <div data-menu="topics" onPointerEnter={onEnter} onPointerLeave={onLeave}>
        <Trigger menu="topics" label={labels.topics} open={open} toggle={toggle} />
        {open === "topics" && (
          <Panel id="nav-topics">
            <div className="mx-auto grid max-w-7xl gap-x-6 gap-y-8 px-6 py-7 lg:grid-cols-4">
              {topics.map((s) => (
                <div key={s.slug} className="min-w-0">
                  <Link href={s.href} className="group/s -m-2 flex items-start gap-3 rounded-2xl p-2 hover:bg-muted">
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
                        <li key={`${c.href} ${c.label}`}>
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
            <Lead text={labels.topicsLead} />
          </Panel>
        )}
      </div>

      {feed.length > 0 && (
        <div data-menu="community" onPointerEnter={onEnter} onPointerLeave={onLeave}>
          <Trigger menu="community" tour="feed" label={labels.community} open={open} toggle={toggle} />
          {open === "community" && (
            <Panel id="nav-community">
              <ul className="mx-auto grid max-w-5xl gap-1 px-6 py-6 sm:grid-cols-2 lg:grid-cols-3">
                {feed.map((i) => (
                  <li key={`${i.href} ${i.label}`}>
                    <RowLink {...glyphCard(i)} />
                  </li>
                ))}
              </ul>
              <Lead text={labels.feedLead} />
            </Panel>
          )}
        </div>
      )}

      {(resources.length > 0 || tools.length > 0) && (
        <div data-menu="more" onPointerEnter={onEnter} onPointerLeave={onLeave}>
          <Trigger menu="more" label={labels.more} open={open} toggle={toggle} />
          {open === "more" && (
            <Panel id="nav-more">
              <div className="mx-auto grid max-w-7xl gap-8 px-6 py-7 lg:grid-cols-[18rem_1fr]">
                {resources.length > 0 && (
                  <div>
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{labels.resources}</p>
                    <ul className="flex flex-col gap-1">
                      {resources.map((s) => (
                        <li key={`${s.href} ${s.label}`}>
                          <RowLink href={s.href} label={s.label} desc={s.desc} icon={<Icon name={s.icon} section={s.slug} className="size-5" />} tint={tintOf(s.slug)} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{labels.tools}</p>
                  <ul className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
                    {tools.map((i) => (
                      <li key={`${i.href} ${i.label}`}>
                        <RowLink {...glyphCard(i)} compact />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <Lead text={labels.moreLead} all={{ href: toolsHref, label: labels.allTools }} />
            </Panel>
          )}
        </div>
      )}

      <Link href={examsHref} data-tour="exams" className="ml-2 flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3.5 py-2 text-[0.95rem] font-semibold text-primary-foreground transition hover:opacity-90">
        <ClipboardCheck className="size-4" /> {labels.startExam}
      </Link>
    </nav>
  );
}

function GlyphIcon({ name }: { name: Glyph }) {
  const G = GLYPHS[name];
  return <G className="size-5" />;
}

/** One menu row: tinted icon tile, label and (unless compact) a one-line description. */
function RowLink({ href, label, desc, icon, tint, compact }: { href: string; label: string; desc: string | null; icon: React.ReactNode; tint: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("group/r flex items-start gap-3 rounded-2xl p-2.5 transition hover:bg-muted", compact && "items-center")}>
      <span className={cn("grid shrink-0 place-items-center rounded-xl", compact ? "size-9" : "size-10", tint)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-semibold text-brand-deep group-hover/r:text-primary">
          {label} <ArrowRight className="size-3.5 opacity-0 transition group-hover/r:translate-x-0.5 group-hover/r:opacity-100" />
        </span>
        {!compact && desc && <span className="mt-0.5 line-clamp-2 block text-sm leading-relaxed text-muted-foreground">{desc}</span>}
      </span>
    </Link>
  );
}

/** The grey strip under a panel: a one-line lead and an optional "all" link. */
function Lead({ text, all }: { text: string; all?: { href: string; label: string } }) {
  return (
    <div className="border-t border-border bg-muted/40">
      <p className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3 text-sm text-muted-foreground">
        {text}
        {all && (
          <Link href={all.href} className="inline-flex shrink-0 items-center gap-1 font-semibold text-foreground hover:underline">
            {all.label} <ArrowRight className="size-3.5" />
          </Link>
        )}
      </p>
    </div>
  );
}

/** Full-width panel hanging from the header (the sticky header is its containing block). */
function Panel({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div id={id} className="animate-menu-in absolute inset-x-0 top-full z-50 border-b border-border bg-card shadow-drop">
      {children}
    </div>
  );
}
