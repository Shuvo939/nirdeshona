import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { SideShell } from "./side-shell";

/*
 * Loading placeholders, one per kind of page, so what appears while a page loads has the shape
 * of the page that is coming (a form for sign-in, paragraphs for a post, rows for a list …).
 */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-muted", className)} aria-hidden />;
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

/** The PageHero shape: backdrop, eyebrow, title, one line of text. */
function HeroBlock({ compact = false }: { compact?: boolean }) {
  return (
    <div className="relative isolate overflow-hidden">
      <div className="blueprint" aria-hidden>
        <div className="blueprint__wash" />
        <div className="blueprint__grid" />
        <div className="blueprint__fade" />
      </div>
      <div className={cn("relative mx-auto max-w-6xl px-4", compact ? "pb-8 pt-8" : "pb-14 pt-11")}>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-5 h-9 w-3/4 max-w-xl" />
        <Skeleton className="mt-4 h-5 w-2/3 max-w-lg" />
      </div>
    </div>
  );
}

const Lines = ({ n, last = "w-2/3" }: { n: number; last?: string }) => (
  <div className="flex flex-col gap-2.5">
    {Array.from({ length: n }, (_, i) => (
      <Skeleton key={i} className={cn("h-4", i === n - 1 ? last : "w-full")} />
    ))}
  </div>
);

/** Card grid (sections, courses, tools, blog lists). */
export function CardsSkeleton() {
  return (
    <Status>
      <HeroBlock />
      <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-10 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-3xl bg-card shadow-soft">
            <Skeleton className="aspect-[16/7] rounded-none" />
            <div className="flex flex-col gap-3 p-5">
              <Skeleton className="h-5 w-4/5" />
              <Lines n={2} />
            </div>
          </div>
        ))}
      </div>
    </Status>
  );
}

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

/** A post or lesson: breadcrumb, title, byline, cover, paragraphs. */
export function ReadingSkeleton() {
  return (
    <Status className="mx-auto max-w-3xl px-4 pb-12 pt-6 sm:pt-10">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-5 h-9 w-full" />
      <Skeleton className="mt-2 h-9 w-2/3" />
      <div className="mt-5 flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="mt-6 aspect-[16/8] w-full rounded-3xl" />
      <div className="mt-8 flex flex-col gap-7">
        <Lines n={4} />
        <Lines n={5} last="w-1/2" />
        <Lines n={3} />
      </div>
    </Status>
  );
}

/** A list page (exams, search, leaderboard): hero, filter chips, rows. */
export function ListSkeleton() {
  return (
    <Status>
      <HeroBlock compact />
      <div className="mx-auto max-w-6xl px-4 pb-10">
        <div className="mb-4 flex gap-2 overflow-hidden">
          {["w-20", "w-24", "w-16", "w-28", "w-20"].map((w, i) => (
            <Skeleton key={i} className={cn("h-9 shrink-0 rounded-full", w)} />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
              <Skeleton className="size-12 shrink-0 rounded-2xl" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-5 w-3/5" />
                <Skeleton className="h-4 w-2/5" />
              </div>
              <Skeleton className="hidden h-9 w-24 rounded-full sm:block" />
            </div>
          ))}
        </div>
      </div>
    </Status>
  );
}

/** A course, exam, tutor or profile page: hero with a side card, then sections. */
export function DetailSkeleton() {
  return (
    <Status>
      <HeroBlock compact />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-10 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-5">
          {[4, 3].map((n, i) => (
            <div key={i} className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <Skeleton className="mb-4 h-6 w-40" />
              <Lines n={n} />
            </div>
          ))}
          <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            <Skeleton className="mb-4 h-6 w-32" />
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 border-t border-border py-3 first:border-0">
                <Skeleton className="size-8 rounded-full" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </div>
        </div>
        <div className="order-first flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft lg:order-none lg:self-start">
          <Skeleton className="aspect-video w-full rounded-2xl" />
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-11 w-full rounded-full" />
          <Lines n={3} />
        </div>
      </div>
    </Status>
  );
}

/** About, privacy, terms, FAQ, help: hero and text. */
export function TextSkeleton() {
  return (
    <Status>
      <HeroBlock compact />
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pb-12">
        {[4, 5, 3, 4].map((n, i) => (
          <div key={i}>
            <Skeleton className="mb-3 h-6 w-1/3" />
            <Lines n={n} />
          </div>
        ))}
      </div>
    </Status>
  );
}

/** Dashboard pages (inside the dashboard tab bar): title, stat tiles, panels. */
export function DashboardSkeleton() {
  return (
    <Status className="mx-auto max-w-6xl px-4 pb-10 pt-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-2 h-4 w-72 max-w-full" />
      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-border lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 bg-card p-4">
            <Skeleton className="size-10 rounded-2xl" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-6 w-12" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-3xl bg-card p-5 shadow-soft">
          <Skeleton className="h-6 w-40" />
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 28 }, (_, i) => (
              <Skeleton key={i} className="aspect-square rounded-lg" />
            ))}
          </div>
        </div>
        <div className="rounded-3xl bg-card p-5 shadow-soft">
          <Skeleton className="h-6 w-36" />
          <div className="mt-4 flex flex-col gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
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

/** Feed, blog and community: composer and post cards. */
export function FeedSkeleton() {
  return (
    <Status className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pb-10 pt-6">
      <div className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-10 flex-1 rounded-full" />
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <div className="mt-4">
            <Lines n={3} />
          </div>
          {i === 0 && <Skeleton className="mt-4 aspect-[16/9] w-full rounded-2xl" />}
          <div className="mt-4 flex gap-6 border-t border-border pt-3">
            {[0, 1, 2].map((k) => (
              <Skeleton key={k} className="h-5 w-16" />
            ))}
          </div>
        </div>
      ))}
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

/** Any other page: hero and two content blocks. */
export function GenericSkeleton() {
  return (
    <Status>
      <HeroBlock compact />
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-10">
        {[4, 3].map((n, i) => (
          <div key={i} className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            <Skeleton className="mb-4 h-6 w-48" />
            <Lines n={n} />
          </div>
        ))}
      </div>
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

/** A page with the full-height sidebar on computers (ui/side-shell.tsx): the menu's shape beside the page's. */
export function SideSkeleton({ children }: { children: ReactNode }) {
  return (
    <SideShell
      sidebar={
        <div className="flex flex-col gap-1.5" aria-hidden>
          {["w-24", "w-20", "w-32", "w-24", "w-28", "w-20", "w-24"].map((w, i) => (
            <div key={i} className="flex h-12 items-center gap-3 px-2.5">
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <Skeleton className={cn("h-4", w)} />
            </div>
          ))}
        </div>
      }
    >
      {children}
    </SideShell>
  );
}
