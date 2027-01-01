"use client";

import { ArrowRight, Bell, BookOpen, BookOpenText, BriefcaseBusiness, Building2, ChartNoAxesColumn, ChevronDown, CircleHelp, ClipboardCheck, ClipboardList, Crown, Files, Flag, GraduationCap, Hammer, House, Info, KeyRound, LifeBuoy, Mail, PenLine, Quote, Repeat, Target, Trophy, Megaphone, UsersRound, type LucideIcon, CvStudioIcon, PhotoStudioIcon, PdfStudioIcon, LettersStudioIcon, ResultsIcon, TextStudioIcon, CalcIcon, DailyIcon } from "@/components/icons";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

import { activeHref } from "./active-link";

/** A menu link with a glyph from GLYPHS. */
export type LinkItem = { href: string; label: string; desc: string | null; glyph: Glyph };
/** One column of the "More" menu. */
export type MoreGroup = { title: string; links: LinkItem[] };
/** An exam level shortcut (SSC, HSC, admission, job…) → /exams?level=. */
export type LevelLink = { href: string; label: string };

export const GLYPHS = {
  home: House,
  posts: BookOpenText,
  groups: UsersRound,
  write: PenLine,
  cv: CvStudioIcon,
  photo: PhotoStudioIcon,
  pdf: PdfStudioIcon,
  letters: LettersStudioIcon,
  results: ResultsIcon,
  text: TextStudioIcon,
  calc: CalcIcon,
  daily: DailyIcon,
  study: Repeat,
  exam: ClipboardCheck,
  practice: Target,
  join: KeyRound,
  course: GraduationCap,
  leaderboard: Trophy,
  circular: Megaphone,
  institution: Building2,
  scores: ChartNoAxesColumn,
  document: Files,
  quote: Quote,
  notice: Bell,
  survey: ClipboardList,
  help: LifeBuoy,
  docs: BookOpen,
  faq: CircleHelp,
  contact: Mail,
  about: Info,
  pricing: Crown,
  work: BriefcaseBusiness,
  report: Flag,
  building: Hammer,
} satisfies Record<string, LucideIcon>;
export type Glyph = keyof typeof GLYPHS;
export const GLYPH_TINT: Record<Glyph, string> = {
  home: "tint-blue",
  posts: "tint-rose",
  groups: "tint-green",
  write: "tint-amber",
  cv: "tint-blue",
  photo: "tint-teal",
  pdf: "tint-rose",
  letters: "tint-violet",
  results: "tint-green",
  text: "tint-sky",
  calc: "tint-amber",
  daily: "tint-orange",
  study: "tint-green",
  exam: "tint-blue",
  practice: "tint-rose",
  join: "tint-amber",
  course: "tint-violet",
  leaderboard: "tint-amber",
  circular: "tint-rose",
  institution: "tint-teal",
  scores: "tint-green",
  document: "tint-blue",
  quote: "tint-violet",
  notice: "tint-amber",
  survey: "tint-green",
  help: "tint-teal",
  docs: "tint-blue",
  faq: "tint-violet",
  contact: "tint-rose",
  about: "tint-teal",
  pricing: "tint-amber",
  work: "tint-green",
  report: "tint-rose",
  building: "tint-orange",
};

export type DesktopLabels = {
  learn: string;
  learnLead: string;
  byLevel: string;
  community: string;
  feedLead: string;
  more: string;
  moreLead: string;
  tools: string;
  toolsLead: string;
  allTools: string;
  allExams: string;
  startExam: string;
};

type Menu = "learn" | "community" | "tools" | "more";

const pill = "flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 xl:px-3 text-[0.93rem] font-medium text-foreground/75 transition hover:bg-muted hover:text-foreground";

/** `here`: the open page is one of this menu's, marked with a line under the name like the community's tabs. */
function Trigger({ menu, label, open, here, toggle, tour }: { menu: Menu; label: string; open: Menu | null; here: boolean; toggle: (m: Menu) => void; tour?: string }) {
  return (
    <span className="relative flex h-(--header-h) items-center">
    <button type="button" data-tour={tour ?? menu} aria-expanded={open === menu} aria-controls={`nav-${menu}`} onClick={() => toggle(menu)} data-here={here || undefined} className={cn(pill, open === menu && "bg-muted text-foreground", here && "font-semibold text-foreground")}>
      {label}
      <ChevronDown className={cn("size-3.5 opacity-60 transition", open === menu && "rotate-180")} />
    </button>
      {here && <span aria-hidden className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-foreground" />}
    </span>
  );
}

/**
 * Desktop menu (lg and up): four mega menus that mirror the phone menu's tabs —
 * Learn & exams (the product), Community, Tools and More (documents, quotes, help, about us) —
 * plus the "Take an exam" button. Opens on hover (after a short delay, so passing over doesn't
 * flash a panel), on click or tap, and from the keyboard; closes on Escape, outside click and navigation.
 */
export function DesktopNav({
  learn,
  levels,
  feed,
  tools,
  more,
  toolsHref,
  examsHref,
  labels,
}: {
  learn: LinkItem[];
  levels: LevelLink[];
  feed: LinkItem[];
  tools: LinkItem[];
  more: MoreGroup[];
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
  const all: [Menu, LinkItem[]][] = [["learn", learn], ["community", feed], ["tools", [...tools, { href: toolsHref, label: labels.allTools, desc: null, glyph: "calc" }]], ["more", more.flatMap((g) => g.links)]];
  const at = activeHref(all.flatMap(([, l]) => l), pathname);
  const here = all.find(([, l]) => l.some((i) => i.href === at))?.[0];
  const glyphCard = (i: LinkItem) => ({ ...i, on: i.href === at, icon: <GlyphIcon name={i.glyph} />, tint: GLYPH_TINT[i.glyph] });

  return (
    <nav ref={root} aria-label="main" className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex">
      <div data-menu="learn" onPointerEnter={onEnter} onPointerLeave={onLeave}>
        <Trigger menu="learn" label={labels.learn} open={open} here={here === "learn"} toggle={toggle} />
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
                <Link href={examsHref} className="group/c relative mt-auto overflow-hidden matte rounded-2xl p-5 text-white">
                  <div aria-hidden className="orbit -right-12 -top-12 size-32 border-white/10" />
                  <ClipboardCheck className="relative size-6 text-white/70" />
                  <p className="relative mt-3 font-semibold">{labels.startExam}</p>
                  <p className="relative mt-1 text-sm leading-relaxed text-white/70">{labels.learnLead}</p>
                  <span className="relative mt-3 inline-flex items-center gap-1 text-sm font-semibold">
                    {labels.allExams} <ArrowRight className="size-3.5 transition group-hover/c:translate-x-0.5" />
                  </span>
                </Link>
              </aside>
            </div>
          </Panel>
        )}
      </div>

      {feed.length > 0 && (
        <div data-menu="community" onPointerEnter={onEnter} onPointerLeave={onLeave}>
          <Trigger menu="community" tour="feed" label={labels.community} open={open} here={here === "community"} toggle={toggle} />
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

      <div data-menu="tools" onPointerEnter={onEnter} onPointerLeave={onLeave}>
        <Trigger menu="tools" label={labels.tools} open={open} here={here === "tools"} toggle={toggle} />
        {open === "tools" && (
          <Panel id="nav-tools">
            <ul className="mx-auto grid max-w-7xl gap-1 px-6 py-6 lg:grid-cols-4">
              {tools.map((i) => (
                <li key={`${i.href} ${i.label}`}>
                  <RowLink {...glyphCard(i)} />
                </li>
              ))}
            </ul>
            <Lead text={labels.toolsLead} all={{ href: toolsHref, label: labels.allTools }} />
          </Panel>
        )}
      </div>

      <div data-menu="more" onPointerEnter={onEnter} onPointerLeave={onLeave}>
        <Trigger menu="more" label={labels.more} open={open} here={here === "more"} toggle={toggle} />
        {open === "more" && (
          <Panel id="nav-more">
            <div className="mx-auto grid max-w-7xl gap-x-8 px-6 py-6 lg:grid-cols-3">
              {more.map((g) => (
                <div key={g.title} className="min-w-0">
                  <p className="mb-2 px-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{g.title}</p>
                  <ul className="flex flex-col gap-0.5">
                    {g.links.map((i) => (
                      <li key={i.href}>
                        <RowLink {...glyphCard(i)} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Lead text={labels.moreLead} />
          </Panel>
        )}
      </div>

      <Link href={examsHref} data-tour="exams" className="ml-2 flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3.5 py-1.5 text-[0.95rem] font-semibold text-primary-foreground transition hover:opacity-90">
        <ClipboardCheck className="size-4" /> {labels.startExam}
      </Link>
    </nav>
  );
}

function GlyphIcon({ name }: { name: Glyph }) {
  const G = GLYPHS[name];
  return <G className="size-5" />;
}

/** One menu row: tinted icon tile, label and a short description. */
function RowLink({ href, label, desc, icon, tint, on }: { on: boolean; href: string; label: string; desc: string | null; icon: React.ReactNode; tint: string }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={cn("group/r flex items-start gap-3 rounded-2xl p-2.5 transition hover:bg-muted", on && "bg-muted")}>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tint)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-semibold text-brand-deep group-hover/r:text-primary">
          {label} <ArrowRight className="size-3.5 opacity-0 transition group-hover/r:translate-x-0.5 group-hover/r:opacity-100" />
        </span>
        {desc && <span className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{desc}</span>}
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
