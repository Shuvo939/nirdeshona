import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Blueprint } from "./page-hero";
import { SideColumn, SideRight, SideShell } from "./side-shell";

/*
 * Loading placeholders, one per kind of page, so what appears while a page loads has the shape
 * of the page that is coming (a form for sign-in, paragraphs for a post, rows for a list …).
 */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-foreground/[0.07]", className)} aria-hidden />;
}

const LABEL = "লোড হচ্ছে… Loading…";

function Status({ children, className }: { children: ReactNode; className?: string }) {
  return (
    // At least a screen tall, so the footer starts below the fold and the real page doesn't push it
    // down when it streams in (that jump counted as layout shift on every page with a skeleton).
    <div role="status" aria-label={LABEL} className={cn("min-h-[100svh]", className)}>
      <span className="sr-only">{LABEL}</span>
      {children}
    </div>
  );
}

type HeroShape = {
  /** Less space under it, like PageHero's `compact`. */
  compact?: boolean;
  /** The 3xl column, like PageHero's `narrow`. */
  narrow?: boolean;
  eyebrow?: boolean;
  /** Pages whose hero has no breadcrumb. */
  crumbs?: boolean;
  text?: boolean;
  /** The drawing at the right on computers. */
  aside?: boolean;
  children?: ReactNode;
};

/** The PageHero shape (ui/page-hero.tsx): the same white band, column and spacing. */
function HeroBlock({ compact, narrow, eyebrow, crumbs = true, text = true, aside, children }: HeroShape) {
  return (
    <section data-page-hero className="relative isolate mb-2 border-b border-border bg-card max-sm:mt-2 sm:mb-4">
      <div className={cn("relative mx-auto px-4 pt-4 sm:pt-8", compact ? "pb-3 sm:pb-5" : "pb-5 sm:pb-7", narrow ? "max-w-3xl" : "max-w-6xl")}>
        {crumbs && <Skeleton className="mb-3 hidden h-5 w-32 rounded-lg sm:block" />}
        <div className={cn(aside && "grid items-center gap-6 md:grid-cols-[1fr_auto] md:gap-10")}>
          <div className="min-w-0">
            {eyebrow && <Skeleton className="mb-2 h-7 w-28 rounded-full" />}
            <Skeleton className="h-8 w-48 max-w-full rounded-xl sm:h-10 sm:w-72" />
            {text && <Skeleton className="mt-2 h-5 w-full max-w-lg rounded-lg" />}
            {children}
          </div>
          {aside && (
            <div className="hidden w-44 md:block lg:w-52">
              <Skeleton className="mx-auto size-36 rounded-full lg:size-40" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

const SearchPill = ({ className }: { className?: string }) => <Skeleton className={cn("h-12 w-full max-w-xl rounded-full", className)} />;

const Chips = ({ w = ["w-16", "w-24", "w-20", "w-28", "w-20"], className }: { w?: string[]; className?: string }) => (
  <div className={cn("flex gap-2 overflow-hidden", className)}>
    {w.map((x, i) => (
      <Skeleton key={i} className={cn("h-9 shrink-0 rounded-full", x)} />
    ))}
  </div>
);

const times = (n: number, f: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => f(i));

/** A small square with two lines beside it: the row used in most lists. */
const Row = ({ round, className, end }: { round?: boolean; className?: string; end?: boolean }) => (
  <div className={cn("flex items-center gap-3", className)}>
    <Skeleton className={cn("size-10 shrink-0", round && "rounded-full")} />
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <Skeleton className="h-4 w-3/5 rounded-lg" />
      <Skeleton className="h-3 w-4/5 rounded-lg" />
    </div>
    {end && <Skeleton className="hidden h-9 w-24 shrink-0 rounded-full sm:block" />}
  </div>
);

const panel = "rounded-3xl bg-card p-4 shadow-soft sm:p-5";

const RowCards = ({ n }: { n: number }) => <>{times(n, (i) => <Row key={i} className={panel} />)}</>;

const Tiles = ({ n = 4, className = "grid-cols-2 lg:grid-cols-4" }: { n?: number; className?: string }) => (
  <div className={cn("grid gap-3", className)}>{times(n, (i) => <Row key={i} className="rounded-2xl bg-card p-4 shadow-soft" />)}</div>
);

/** Cards with a cover (courses, posts). */
const CoverCards = ({ n = 6 }: { n?: number }) => (
  <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
    {times(n, (i) => (
      <div key={i} className="flex gap-3.5 rounded-3xl bg-card p-3.5 shadow-soft sm:flex-col sm:gap-0 sm:overflow-hidden sm:p-0">
        <Skeleton className="aspect-square w-[5.5rem] shrink-0 rounded-2xl sm:aspect-[16/8] sm:w-full sm:rounded-none" />
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:p-5">
          <Skeleton className="h-5 w-4/5 rounded-lg" />
          <Lines n={2} />
        </div>
      </div>
    ))}
  </div>
);

const Lines = ({ n, last = "w-2/3" }: { n: number; last?: string }) => (
  <div className="flex flex-col gap-2.5">
    {Array.from({ length: n }, (_, i) => (
      <Skeleton key={i} className={cn("h-4 rounded-lg", i === n - 1 ? last : "w-full")} />
    ))}
  </div>
);

/** Sign-in, sign-up and password pages: logo, title, then a form card. */
export function AuthSkeleton() {
  return (
    <Status className="mx-auto w-full max-w-[26rem] px-4 py-6 sm:py-12">
      <div className="flex flex-col items-center">
        <Skeleton className="h-9 w-32 rounded-xl" />
        <Skeleton className="mt-3 h-7 w-48" />
        <Skeleton className="mt-2 h-4 w-60" />
      </div>
      <div className="mt-5 flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-7">
        <Skeleton className="h-11 w-full rounded-full" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-px flex-1 rounded-none" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-px flex-1 rounded-none" />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ))}
        <Skeleton className="mt-1 h-11 w-full rounded-full" />
        <Skeleton className="mx-auto h-4 w-40" />
      </div>
    </Status>
  );
}

/** Admin pages (inside the admin sidebar): header, toolbar, table rows. */
export function AdminSkeleton() {
  return (
    <Status>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <div className="mt-5 flex flex-wrap gap-2">
        <Skeleton className="h-10 w-full max-w-xs rounded-xl" />
        <Skeleton className="h-10 w-28 rounded-xl" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex gap-4 border-b border-border bg-muted/40 px-4 py-3">
          {["w-1/3", "w-1/6", "w-1/6", "w-1/6"].map((w, i) => (
            <Skeleton key={i} className={cn("h-3", w)} />
          ))}
        </div>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-0">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-1/6" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="ml-auto h-4 w-12" />
          </div>
        ))}
      </div>
    </Status>
  );
}

function ThreadBody() {
  return (
    <>
      <div className="flex items-center gap-3 border-b border-border pb-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 py-4">
        {["w-1/2", "ml-auto w-2/5", "w-3/5", "ml-auto w-1/3", "w-2/5"].map((w, i) => (
          <Skeleton key={i} className={cn("h-10 rounded-3xl", w)} />
        ))}
      </div>
      <Skeleton className="h-11 w-full rounded-full" />
    </>
  );
}

/** Messages while the conversation list itself loads: list beside a chat (list only on phones). */
export function ChatSkeleton() {
  return (
    <Status className="mx-auto flex w-full max-w-7xl gap-4 md:h-[calc(100dvh-4rem-1px)] md:p-4 lg:h-[calc(100dvh-4.5rem-1px)]">
      <div className="flex min-h-[calc(100dvh-4rem-1px)] w-full flex-col gap-1 bg-card p-3 md:min-h-0 md:w-[22rem] md:shrink-0 md:rounded-3xl md:shadow-soft lg:w-[24rem]">
        <Skeleton className="mb-2 h-10 w-full rounded-full" />
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl p-2">
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-full" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden flex-1 flex-col rounded-3xl bg-card p-4 shadow-soft md:flex">
        <ThreadBody />
      </div>
    </Status>
  );
}

/**
 * The chat pane while a conversation loads (the list is already on screen). `overlay`: an open
 * conversation covers the screen on phones, like the chat itself; otherwise the pane is wide-screen only.
 */
export function ThreadSkeleton({ overlay = false }: { overlay?: boolean }) {
  return (
    <Status
      className={cn(
        "flex-col bg-card p-4 md:h-full md:rounded-3xl md:shadow-soft",
        overlay ? "fixed inset-0 z-50 flex h-dvh md:static md:z-auto" : "hidden md:flex",
      )}
    >
      <ThreadBody />
    </Status>
  );
}

/** Taking an exam: timer bar, question, options. */
export function QuestionSkeleton() {
  return (
    <Status className="mx-auto max-w-3xl px-4 pb-10 pt-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3 shadow-soft">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-8 w-20 rounded-full" />
      </div>
      <Skeleton className="mt-3 h-2 w-full rounded-full" />
      <div className="mt-5 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <Skeleton className="h-4 w-24" />
        <div className="mt-4">
          <Lines n={2} last="w-3/4" />
        </div>
        <div className="mt-6 flex flex-col gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="mt-5 flex justify-between">
        <Skeleton className="h-11 w-28 rounded-full" />
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
    </Status>
  );
}

/** The visitors' home page: big title and drawing, quick tiles, the numbers. */
export function HomeSkeleton() {
  return (
    <Status>
      <div className="relative isolate overflow-hidden">
      <Blueprint />
      <div className="relative mx-auto max-w-6xl px-4 pb-8 pt-9 sm:pb-16 sm:pt-14">
        <div className="grid items-center gap-5 sm:gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          <div className="flex flex-col items-center lg:items-start">
            <Skeleton className="h-10 w-72 max-w-full rounded-xl sm:h-14 sm:w-[30rem]" />
            <Skeleton className="mt-4 h-5 w-full max-w-xl rounded-lg" />
            <Skeleton className="mt-2 h-5 w-3/4 max-w-md rounded-lg" />
            <SearchPill className="mt-6 h-14 sm:mt-7" />
            <Skeleton className="mt-5 h-4 w-72 max-w-full rounded-lg" />
          </div>
          <Skeleton className="mx-auto aspect-square w-full max-w-[15rem] rounded-full sm:max-w-sm lg:max-w-[22rem]" />
        </div>
        <div className="mx-auto mt-5 grid max-w-xl grid-cols-4 gap-2 sm:mt-10 sm:gap-3">
          {times(4, (i) => (
            <div key={i} className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-1 py-3 sm:py-4">
              <Skeleton className="size-10 rounded-xl sm:size-11" />
              <Skeleton className="h-3 w-12 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
      </div>
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border shadow-soft lg:grid-cols-4">
          {times(4, (i) => <Row key={i} className="bg-card p-4 sm:p-5" />)}
        </div>
        <div className="mt-12 grid gap-4 sm:mt-20 sm:grid-cols-2">
          {times(4, (i) => (
            <div key={i} className="rounded-3xl bg-card p-5 shadow-soft">
              <Row />
              <Chips className="mt-4" w={["w-20", "w-24", "w-16"]} />
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** Study: hero with a drawing, "what to do" rows, then panels beside a narrow column. */
export function StudySkeleton() {
  return (
    <Status>
      <HeroBlock aside />
      <div className="mx-auto max-w-6xl px-4 pb-6">
        <Row end className="rounded-3xl bg-card p-6 shadow-soft sm:p-8" />
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-10">
        <Skeleton className="h-6 w-40 rounded-lg" />
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
          {times(9, (i) => (
            <div key={i} className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft max-lg:last:col-span-2 lg:flex-row lg:items-center">
              <Skeleton className="size-11 shrink-0" />
              <div className="flex-1">
                <Skeleton className="h-4 w-24 rounded-lg" />
                <Skeleton className="mt-2 h-3 w-full max-w-40 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** A study tool: its short header, then the work at the left and help at the right on computers. */
export function StudyToolSkeleton() {
  return (
    <Status>
      <div className="border-b border-border bg-card max-sm:mt-2">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:py-6">
          <Skeleton className="size-11 shrink-0 sm:size-14" />
          <Skeleton className="h-6 w-44 rounded-lg" />
          <Skeleton className="ml-auto size-11 rounded-full" />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-4 px-4 pb-10 pt-4 sm:pt-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-6">
        <div className={cn(panel, "flex flex-col gap-4")}>
          <Skeleton className="h-11 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-12 w-40 rounded-full" />
        </div>
        <div className={cn(panel, "hidden lg:block")}>{times(3, (i) => <Row key={i} className="py-2" />)}</div>
      </div>
    </Status>
  );
}

/** Exams: search in the hero, three shortcuts, class tiles, exam cards. */
export function ExamsSkeleton() {
  return (
    <Status>
      <HeroBlock compact crumbs={false}>
        <SearchPill className="mt-3 h-11" />
      </HeroBlock>
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {times(3, (i) => (
            <div key={i} className="flex flex-col items-center gap-2 rounded-2xl bg-card p-3 shadow-soft sm:flex-row sm:p-4">
              <Skeleton className="size-10 shrink-0" />
              <Skeleton className="h-4 w-16 rounded-lg sm:w-28" />
            </div>
          ))}
        </div>
        {/* A member opens in their own class: the filters, then the list. A guest chooses a class first. */}
        <div className="member-only">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-card p-1.5 shadow-soft">
              {times(3, (i) => (
                <div key={i} className="flex flex-col gap-1.5 px-3 py-2.5 sm:px-4">
                  <Skeleton className="h-3 w-10 rounded-lg" />
                  <Skeleton className="h-4 w-4/5 rounded-lg" />
                </div>
              ))}
            </div>
            <div className="flex gap-2 overflow-hidden">
              {times(4, (i) => (
                <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-full" />
              ))}
            </div>
          </div>
        </div>
        <Skeleton className="guest-only h-6 w-40 rounded-lg" />
        <div className="guest-only grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {times(8, (i) => (
            <div key={i} className="flex h-14 items-center justify-between gap-3 rounded-2xl bg-card px-4 shadow-soft">
              <Skeleton className="h-4 w-1/2 rounded-lg" />
              <Skeleton className="size-6 rounded-full" />
            </div>
          ))}
        </div>
        <Skeleton className="guest-only mt-4 h-6 w-40 rounded-lg" />
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {times(3, (i) => (
            <div key={i} className={panel}>
              <Row />
              <div className="mt-4">
                <Lines n={2} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** Courses: numbers, search and a drawing in the hero, two rows of chips, cover cards. */
export function CoursesSkeleton() {
  return (
    <Status>
      <HeroBlock compact crumbs={false}>
        <SearchPill className="mt-3 h-11" />
      </HeroBlock>
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4">
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-card p-1.5 shadow-soft">
            {times(2, (i) => (
              <div key={i} className="flex flex-col gap-1.5 px-3 py-2.5 sm:px-4">
                <Skeleton className="h-3 w-10 rounded-lg" />
                <Skeleton className="h-4 w-3/5 rounded-lg" />
              </div>
            ))}
          </div>
          <Chips w={["w-14", "w-24", "w-24"]} />
        </div>
        <CoverCards />
      </div>
    </Status>
  );
}

/** Tools: hero with a drawing, search, chips; rows on phones, cards on computers. */
export function ToolsSkeleton() {
  return (
    <Status>
      <HeroBlock aside>
        <Chips className="mt-4" w={["w-32", "w-32", "w-28"]} />
      </HeroBlock>
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4">
        <Skeleton className="h-14 w-full" />
        <Chips />
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
          {times(12, (i) => (
            <div key={i} className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-soft sm:flex-col sm:items-start sm:rounded-3xl sm:p-5">
              <Skeleton className="size-11 shrink-0" />
              <div className="w-full">
                <Skeleton className="mb-2 h-4 w-2/3 rounded-lg" />
                <Skeleton className="h-3 w-full rounded-lg" />
                <Skeleton className="mt-2 hidden h-3 w-4/5 rounded-lg sm:block" />
                <Skeleton className="mt-5 hidden h-4 w-16 rounded-lg sm:block" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** One tool: hero, the tool's panel, related tools. */
export function ToolSkeleton() {
  return (
    <Status>
      <HeroBlock aside>
        <Chips className="mt-5" w={["w-32", "w-28", "w-10"]} />
      </HeroBlock>
      <div className="mx-auto max-w-6xl px-4 pb-6">
        <div className="grid gap-5 lg:grid-cols-2">
          {times(2, (i) => (
            <div key={i} className={cn(panel, "flex flex-col gap-4 sm:p-6")}>
              <Skeleton className="h-4 w-28 rounded-lg" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-4 w-24 rounded-lg" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-11 w-40 rounded-full" />
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-3 px-4 pb-12 sm:grid-cols-2 lg:grid-cols-3">
        <RowCards n={3} />
      </div>
    </Status>
  );
}

/** A section or blog topic: hero with a drawing, chips, cover cards. */
export function SectionSkeleton() {
  return (
    <Status>
      <HeroBlock eyebrow aside />
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4">
        <Chips w={["w-14", "w-20", "w-20", "w-24", "w-28", "w-20", "w-20"]} />
        <CoverCards />
      </div>
    </Status>
  );
}

/** Pricing: the plan cards. */
export function PricingSkeleton() {
  return (
    <Status>
      <HeroBlock eyebrow />
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-10 sm:gap-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {times(6, (i) => (
            <div key={i} className="flex flex-col rounded-3xl bg-card p-6 shadow-soft">
              <Skeleton className="h-6 w-28 rounded-lg" />
              <Skeleton className="mt-2 h-4 w-4/5 rounded-lg" />
              <Skeleton className="mt-7 h-10 w-36 rounded-xl" />
              <Skeleton className="mt-5 h-4 w-28 rounded-lg" />
              <Skeleton className="mt-4 h-11 w-full rounded-full" />
              <Skeleton className="mt-2 h-11 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** One narrow column of cards (notices, surveys, questions and answers, search). */
export function ColumnSkeleton({ width = "max-w-3xl", search, chips, tall, rows = 6 }: { width?: "max-w-2xl" | "max-w-3xl" | "max-w-4xl" | "max-w-5xl"; /** A search field in the hero. */ search?: boolean; chips?: boolean; /** Cards with a paragraph rather than a row. */ tall?: boolean; rows?: number }) {
  return (
    <Status>
      <HeroBlock narrow={width === "max-w-3xl"} text={!search}>
        {search && <SearchPill className="mt-6 max-w-none" />}
      </HeroBlock>
      <div className={cn("mx-auto px-4", width)}>
        <div className="flex flex-col gap-3">
          {chips && <Chips className="mb-1" />}
          {tall
            ? times(rows, (i) => (
                <div key={i} className={cn(panel, "sm:p-6")}>
                  <Skeleton className="mb-4 h-5 w-1/2 rounded-lg" />
                  <Lines n={3} />
                </div>
              ))
            : <RowCards n={rows} />}
        </div>
      </div>
    </Status>
  );
}

/** Job circulars: search, chips, two columns of cards. */
export function CircularsSkeleton() {
  return (
    <Status>
      <HeroBlock />
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4">
        <SearchPill className="max-w-none" />
        <Chips />
        <div className="grid gap-4 md:grid-cols-2">
          {times(6, (i) => (
            <div key={i} className={panel}>
              <Row />
              <div className="mt-4">
                <Lines n={2} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** Leaderboard: two cards of names. */
export function LeaderboardSkeleton() {
  return (
    <Status>
      <HeroBlock />
      <div className="mx-auto grid max-w-5xl items-start gap-5 px-4 pb-6 lg:grid-cols-[1fr_1.3fr]">
        {[4, 7].map((n) => (
          <div key={n} className={cn(panel, "flex flex-col gap-5")}>
            <Skeleton className="h-6 w-36 rounded-lg" />
            {times(n, (i) => <Row key={i} round />)}
          </div>
        ))}
      </div>
    </Status>
  );
}

/** A form or a list beside a narrow column (contact, institutions). */
export function FormSkeleton({ width = "max-w-6xl" }: { width?: "max-w-5xl" | "max-w-6xl" }) {
  return (
    <Status>
      <HeroBlock />
      <div className={cn("mx-auto grid gap-6 px-4 pb-12", width === "max-w-5xl" ? "max-w-5xl md:grid-cols-[1fr_22rem]" : "max-w-6xl lg:grid-cols-[minmax(0,1fr)_20rem]")}>
        <div className={cn(panel, "flex flex-col gap-4 sm:p-6")}>
          {times(3, (i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24 rounded-lg" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          ))}
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-11 w-36 rounded-full" />
        </div>
        <div className="flex flex-col gap-4">
          <RowCards n={3} />
        </div>
      </div>
    </Status>
  );
}

/** About us: the mission card, four values, two panels. */
export function AboutSkeleton() {
  return (
    <Status>
      <HeroBlock eyebrow />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
        <div className="grid gap-6 rounded-3xl bg-card p-6 shadow-soft sm:p-8 lg:grid-cols-[auto_1fr]">
          <Skeleton className="size-14" />
          <div>
            <Skeleton className="mb-4 h-7 w-48 rounded-lg" />
            <Lines n={3} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {times(4, (i) => (
            <div key={i} className="rounded-3xl bg-card p-5 shadow-soft">
              <Skeleton className="mb-4 size-11" />
              <Lines n={3} />
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** Work with us: three reasons, four numbers, openings in two columns. */
export function WorkSkeleton() {
  return (
    <Status>
      <HeroBlock />
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 sm:gap-16">
        <div className="grid gap-4 sm:grid-cols-3">
          {times(3, (i) => (
            <div key={i} className="rounded-3xl bg-card p-5 shadow-soft">
              <Skeleton className="mb-4 size-11" />
              <Lines n={3} />
            </div>
          ))}
        </div>
        <Tiles className="grid-cols-2 sm:grid-cols-4" />
        <div className="grid gap-4 md:grid-cols-2">
          <RowCards n={4} />
        </div>
      </div>
    </Status>
  );
}

/** Privacy and terms: contents at the left on computers, one card per section. */
export function TextSkeleton() {
  return (
    <Status>
      <HeroBlock>
        <Skeleton className="mt-3 h-4 w-40 rounded-lg" />
      </HeroBlock>
      <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 pb-12 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div className={cn(panel, "hidden flex-col gap-4 lg:flex")}>
          {times(9, (i) => <Skeleton key={i} className={cn("h-4 rounded-lg", i % 2 ? "w-3/5" : "w-4/5")} />)}
        </div>
        <div className="flex flex-col gap-4">
          {[4, 5, 3, 4].map((n, i) => (
            <div key={i} className={cn(panel, "sm:p-6")}>
              <Skeleton className="mb-4 h-6 w-1/3 rounded-lg" />
              <Lines n={n} />
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** Help centre (inside its sidebar): search and chips in the hero, Disha, popular answers, topics. */
export function HelpSkeleton() {
  return (
    <Status className="w-full">
      <HeroBlock>
        <SearchPill className="mt-4" />
        <Chips className="mt-3" w={["w-24", "w-24", "w-28"]} />
      </HeroBlock>
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-12 pt-2 sm:gap-10">
        <Row round className={panel} />
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
          {times(4, (i) => (
            <div key={i} className="flex items-start gap-3 rounded-3xl bg-card p-4 shadow-soft sm:flex-col">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="w-full">
                <Lines n={2} />
              </div>
            </div>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {times(4, (i) => (
            <div key={i} className="rounded-3xl bg-card p-5 shadow-soft">
              <Row />
              <div className="mt-5">
                <Lines n={4} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

const SideCard = ({ rows = 4 }: { rows?: number }) => (
  <div className="rounded-2xl bg-card p-4 shadow-soft">
    <Skeleton className="mb-4 h-4 w-28 rounded-lg" />
    <div className="flex flex-col gap-4">
      {times(rows, (i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-full rounded-lg" />
          <Skeleton className="h-3 w-1/2 rounded-lg" />
        </div>
      ))}
    </div>
  </div>
);

/** A page between two full-height columns on computers (ui/side-shell.tsx); only the middle on phones. */
export function SideSkeleton({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <SideShell
      sidebar={
        <div className="flex flex-col gap-1.5" aria-hidden>
          {["w-24", "w-20", "w-32", "w-24", "w-28", "w-20", "w-24"].map((w, i) => (
            <div key={i} className="flex h-12 items-center gap-3 px-2.5">
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <Skeleton className={cn("h-4 rounded-lg", w)} />
            </div>
          ))}
        </div>
      }
    >
      <SideRight
        right={
          <>
            <SideCard rows={3} />
            <SideCard rows={5} />
          </>
        }
      >
        <SideColumn className={className}>{children}</SideColumn>
      </SideRight>
    </SideShell>
  );
}

const PostCard = () => (
  <article className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
    <Row round />
    <div className="mt-4">
      <Lines n={3} />
    </div>
    <div className="mt-4 flex justify-between border-t border-border pt-3">
      {times(3, (k) => <Skeleton key={k} className="h-5 w-16 rounded-lg" />)}
    </div>
  </article>
);

/** Community and groups: the filter chips on phones, the composer, posts. */
export function FeedSkeleton() {
  return (
    <SideSkeleton>
      <Status className="flex w-full flex-col gap-2 sm:gap-4">
        <Chips className="lg:hidden" />
        <div className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <Skeleton className="h-10 flex-1 rounded-full" />
        </div>
        {times(3, (i) => <PostCard key={i} />)}
      </Status>
    </SideSkeleton>
  );
}

/** The quotes: today's quote large (or a title), search, order, cards. */
export function QuotesSkeleton() {
  return (
    <SideSkeleton>
      <Status className="flex w-full flex-col gap-2 sm:gap-4">
        <Skeleton className="h-64 w-full rounded-3xl bg-border" />
        <Skeleton className="h-12 rounded-full bg-card max-sm:mx-3" />
        <Skeleton className="h-11 w-72 rounded-full max-sm:mx-3" />
        {times(3, (i) => (
          <div key={i} className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-soft">
            <Skeleton className="size-7 rounded-lg" />
            <Skeleton className="h-5 w-full rounded-lg" />
            <Skeleton className="h-5 w-3/4 rounded-lg" />
            <Skeleton className="mt-2 h-4 w-32 rounded-lg" />
          </div>
        ))}
      </Status>
    </SideSkeleton>
  );
}

/** The blog: cover with the logo card, tabs, posts. */
export function BlogSkeleton() {
  return (
    <SideSkeleton>
      <Status className="flex w-full flex-col gap-2 sm:gap-4">
        <div className="overflow-hidden rounded-3xl bg-card shadow-soft">
          <Skeleton className="h-32 w-full rounded-none sm:h-56" />
          <div className="px-4 pb-4 sm:px-6">
            <Skeleton className="-mt-8 size-16 rounded-2xl bg-border sm:-mt-10 sm:size-20" />
            <Skeleton className="mt-3 h-7 w-44 rounded-lg" />
            <Skeleton className="mt-2 h-4 w-4/5 rounded-lg" />
            <Skeleton className="mt-4 h-10 w-full rounded-xl" />
          </div>
        </div>
        <Chips w={["w-24", "w-20", "w-20"]} className="max-sm:px-4" />
        {times(3, (i) => <PostCard key={i} />)}
      </Status>
    </SideSkeleton>
  );
}

/** The member's own home: greeting with the day's goal, continue, sections. */
export function MeSkeleton() {
  return (
    <SideSkeleton>
      <Status className="flex w-full flex-col gap-2 sm:gap-4">
        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <Skeleton className="size-14 shrink-0 rounded-full sm:size-16" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-20 rounded-lg" />
              <Skeleton className="mt-2 h-7 w-40 max-w-full rounded-lg" />
              <Skeleton className="mt-2 h-4 w-32 max-w-full rounded-lg" />
            </div>
            <Skeleton className="size-[5.25rem] shrink-0 rounded-full" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">{times(3, (i) => <Skeleton key={i} className="h-[3.75rem]" />)}</div>
          <Skeleton className="mt-4 h-11 w-full rounded-full sm:w-40" />
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-4">{times(3, (i) => <Skeleton key={i} className="mx-auto h-5 w-16 rounded-lg" />)}</div>
        </section>
        <section className={panel}>
          <Skeleton className="mb-4 h-6 w-32 rounded-lg" />
          <Skeleton className="h-16 w-full" />
        </section>
        <section className={panel}>
          <Skeleton className="mb-4 h-6 w-28 rounded-lg" />
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
            {times(12, (i) => (
              <div key={i} className={cn("flex flex-col items-center gap-2", i > 7 && "max-sm:hidden")}>
                <Skeleton className="size-11" />
                <Skeleton className="h-3 w-12 rounded-lg" />
              </div>
            ))}
          </div>
        </section>
      </Status>
    </SideSkeleton>
  );
}

/** A post: one white sheet with the breadcrumb, title, byline and paragraphs. */
function Sheet() {
  return (
    <article className="rounded-3xl bg-card p-4 shadow-soft sm:p-8">
      <Skeleton className="h-4 w-40 rounded-lg" />
      <Skeleton className="mt-5 h-9 w-full rounded-xl" />
      <Skeleton className="mt-2 h-9 w-2/3 rounded-xl" />
      <Skeleton className="mt-4 h-5 w-11/12 rounded-lg" />
      <div className="mt-5 flex items-center gap-3 border-b border-border pb-4">
        <Skeleton className="size-9 rounded-full" />
        <Skeleton className="h-4 w-48 max-w-[60%] rounded-lg" />
      </div>
      <div className="mt-7 flex flex-col gap-8">
        <Lines n={4} />
        <Lines n={5} last="w-1/2" />
        <Lines n={4} />
        <Lines n={3} />
      </div>
    </article>
  );
}

export function ArticleSkeleton() {
  return (
    <SideSkeleton className="feed-canvas--sm">
      <Status className="w-full">
        <Sheet />
      </Status>
    </SideSkeleton>
  );
}

/** A lesson, in the course's own frame. */
export function ReadingSkeleton() {
  return (
    <Status className="mx-auto w-full max-w-3xl pb-12 sm:px-4 sm:pt-6">
      <Sheet />
    </Status>
  );
}

/** A lesson of any course: the course's bar, its lessons at the left, the lesson, progress and tools at the right. */
export function LessonSkeleton() {
  return (
    <div className="course-ui bg-surface">
      <div data-site-header className="sticky top-0 z-30 border-b border-border bg-background" aria-hidden>
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 lg:h-[4.5rem]">
          <Skeleton className="size-9 shrink-0 rounded-xl" />
          <Skeleton className="size-9 shrink-0 rounded-xl max-sm:hidden" />
          <div className="flex-1">
            <Skeleton className="h-5 w-40 max-w-full rounded-lg" />
            <Skeleton className="mt-2 h-1.5 w-full rounded-full" />
          </div>
          <Skeleton className="h-10 w-24 shrink-0 rounded-full lg:hidden" />
          <Skeleton className="size-9 shrink-0 rounded-full" />
        </div>
      </div>
      <SideShell
        sidebar={
          <div className="flex flex-col gap-4" aria-hidden>
            <Skeleton className="h-6 w-32 rounded-lg" />
            {times(9, (i) => (
              <div key={i} className="flex items-start gap-3">
                <Skeleton className="size-5 shrink-0 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="mt-2 h-3 w-20 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        }
      >
        <SideRight
          right={
            <>
              <SideCard rows={2} />
              <SideCard rows={3} />
            </>
          }
        >
          <Status className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 lg:px-6">
            <div>
              <Skeleton className="h-4 w-48 rounded-lg" />
              <Skeleton className="mt-3 h-8 w-3/4 rounded-xl" />
              <Skeleton className="mt-3 h-4 w-32 rounded-lg" />
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
              <Lines n={4} />
              <Skeleton className="my-6 h-6 w-40 rounded-lg" />
              <Lines n={5} />
              <Skeleton className="my-6 h-6 w-48 rounded-lg" />
              <Lines n={4} />
            </div>
          </Status>
        </SideRight>
      </SideShell>
    </div>
  );
}

/** Dashboard overview: cover with the photo, continue beside the profile, numbers. */
export function DashboardSkeleton() {
  return (
    <>
      <section data-cover className="mx-auto mb-2 max-w-6xl sm:mb-4 sm:px-4 lg:mb-6 lg:px-0">
        <div className="overflow-hidden bg-card shadow-soft sm:rounded-3xl">
          <Skeleton className="h-32 w-full rounded-none sm:h-36" />
          <div className="px-4 pb-5 sm:px-6">
            <Skeleton className="-mt-9 size-24 rounded-full bg-border sm:-mt-12 sm:size-28" />
            <Skeleton className="mt-3 h-7 w-52 rounded-lg" />
            <Skeleton className="mt-2 h-4 w-28 rounded-lg" />
            <div className="mt-4 flex max-w-md gap-2">
              <Skeleton className="h-10 flex-1 rounded-xl" />
              <Skeleton className="h-10 flex-1 rounded-xl" />
              <Skeleton className="size-10 rounded-xl" />
            </div>
          </div>
        </div>
      </section>
      <Status className="mx-auto max-w-6xl px-4 pb-10 lg:px-0">
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <Skeleton className="mb-4 h-6 w-36 rounded-lg" />
              <Lines n={2} />
              <Chips className="mt-5" w={["w-28", "w-28"]} />
            </div>
            <Row className="rounded-3xl bg-card p-5 shadow-soft sm:p-6" />
          </div>
          <Skeleton className="h-6 w-32 rounded-lg" />
          <Tiles />
        </div>
      </Status>
    </>
  );
}

/** Any other dashboard page: its title card, then numbers, cards in two columns or one narrow list. */
export function DashPageSkeleton({ width = "max-w-5xl", tiles, panels, columns = 1, children, rows = 6 }: { width?: "max-w-3xl" | "max-w-5xl"; tiles?: boolean; /** Cards of small boxes (my plan). */ panels?: boolean; columns?: 1 | 2; children?: ReactNode; rows?: number }) {
  return (
    <>
      <HeroBlock compact crumbs={false} />
      <Status className={cn("mx-auto px-4 pb-8", width)}>
        <div className="flex flex-col gap-4">
          {tiles && <Tiles />}
          {children ??
            (panels ? (
              times(3, (i) => (
                <div key={i} className={cn(panel, "sm:p-6")}>
                  <Skeleton className="mb-4 h-6 w-36 rounded-lg" />
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">{times(3, (k) => <Skeleton key={k} className={cn("h-24", k === 2 && "max-lg:hidden")} />)}</div>
                </div>
              ))
            ) : (
            <div className={cn("grid gap-3", columns === 2 && "sm:grid-cols-2")}>
              <RowCards n={rows} />
            </div>
            ))}
        </div>
      </Status>
    </>
  );
}

/** Settings: chips for the groups, then cards of switches and fields. */
export function SettingsSkeleton() {
  return (
    <DashPageSkeleton width="max-w-3xl">
      <Chips />
      {times(3, (i) => (
        <div key={i} className={cn(panel, "flex flex-col gap-4 sm:p-6")}>
          <Skeleton className="h-6 w-40 rounded-lg" />
          <Row />
          <Row />
        </div>
      ))}
    </DashPageSkeleton>
  );
}
