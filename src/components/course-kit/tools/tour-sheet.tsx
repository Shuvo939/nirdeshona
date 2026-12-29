"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { ArrowLeft, ArrowRight, Check, MapPin } from "@/components/icons";
import { FEATURE_ICON, FeatureShot } from "@/components/course-kit/features";
import { useCourseTalk } from "@/components/course-kit/talk";
import { openSathi } from "@/components/help/open-sathi";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber } from "@/lib/i18n/config";
import type { FeatureId } from "@/lib/i18n/ict-features";
import { featuresOf } from "@/lib/i18n/kit-features";
import { cn } from "@/lib/utils";

import { CONTENTS_EVENT } from "../course-shell-client";
import { openTool, type ToolId } from "../course-tools";
import type { ToolProps } from "./shared";
import { useKit } from "../kit-context";

/** Features that are a page of the course; the rest are popups, or live inside lessons (no button). */
const PAGE: Partial<Record<FeatureId, string>> = { tests: "/tests", labs: "/lab", code: "/code", challenges: "/challenges", progress: "/progress", written: "/ict-world-bangladesh#cq", board: "/tests#board" };
const TOOL: Partial<Record<FeatureId, ToolId>> = { marks: "marks", search: "search", study: "study", settings: "settings", goal: "settings" };

/** The course's feature tour: one feature at a time (swipe, keys or buttons), each with a button that opens it. */
export default function TourSheet({ locale, close, onClose }: ToolProps) {
  const kit = useKit();
  const F = featuresOf(kit.id, locale);
  const [at, setAt] = useState(0);
  const router = useRouter();
  const talk = useCourseTalk();
  const from = useRef<number | null>(null);
  const f = F.items[at];
  const last = at === F.items.length - 1;
  const I = FEATURE_ICON[f.id];
  const go = (d: number) => setAt((x) => Math.min(F.items.length - 1, Math.max(0, x + d)));

  const run: (() => void) | null = PAGE[f.id]
    ? () => router.push(`/${locale}${kit.path}${f.id === "code" && kit.id !== "ict" ? "/studio" : PAGE[f.id]}`)
    : TOOL[f.id]
      ? () => openTool(TOOL[f.id]!)
      : f.id === "contents"
        ? () => window.dispatchEvent(new Event(CONTENTS_EVENT))
        : f.id === "tutor"
          ? () => openSathi()
          : f.id === "notes" || f.id === "news" || (f.id === "qa" && !talk.old)
            ? () => talk.open(f.id as "qa" | "notes" | "news")
            : null;

  return (
    <Overlay open onClose={onClose} side="full" title={F.tour} closeLabel={close} bodyClassName="course-ui flex flex-col bg-[var(--canvas)]">
      <div
        className="flex min-h-0 flex-1 flex-col"
        onKeyDown={(e) => (e.key === "ArrowRight" ? go(1) : e.key === "ArrowLeft" ? go(-1) : undefined)}
        onTouchStart={(e) => (from.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = from.current === null ? 0 : e.changedTouches[0].clientX - from.current;
          from.current = null;
          if (Math.abs(d) > 60) go(d < 0 ? 1 : -1);
        }}
      >
        <div className="px-4 pt-4">
          <div className="flex gap-1" role="progressbar" aria-valuemin={1} aria-valuemax={F.items.length} aria-valuenow={at + 1} aria-label={F.tour}>
            {F.items.map((x, i) => (
              <span key={x.id} className={cn("h-1.5 flex-1 rounded-full transition", i <= at ? "bg-go" : "bg-foreground/15")} />
            ))}
          </div>
          <p className="mt-2 flex justify-between text-sm text-muted-foreground">
            <span className="font-semibold">{F.groups[f.group]}</span>
            <span className="tabular-nums">{F.of.replace("{i}", formatNumber(at + 1, locale)).replace("{n}", formatNumber(F.items.length, locale))}</span>
          </p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
          <article key={f.id} className="mx-auto flex max-w-2xl flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:p-6">
            {f.shot ? (
              <FeatureShot id={f.id} alt={f.title} eager className="mx-auto w-52 shrink-0 sm:w-60" />
            ) : (
              <span className="mx-auto grid aspect-[4/3] w-full max-w-60 shrink-0 place-items-center rounded-2xl bg-muted sm:aspect-[3/4] sm:w-60">
                <I className="size-20" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="flex items-center gap-2 text-xl font-bold leading-snug">
                <I className="size-6 shrink-0" /> {f.title}
              </h3>
              <p className="mt-2 leading-relaxed">{f.text}</p>
              <p className="mt-3 flex gap-2 rounded-2xl bg-muted px-3.5 py-3 text-[15px] leading-relaxed">
                <MapPin className="mt-1 size-4 shrink-0" aria-label={F.where} /> <span>{f.how}</span>
              </p>
              {run && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    // After this sheet has let go of the page.
                    window.setTimeout(run, 0);
                  }}
                  className="mt-3 inline-flex h-11 items-center gap-2 rounded-2xl border border-border px-4 text-[15px] font-semibold transition hover:bg-muted active:scale-95"
                >
                  {F.open} <ArrowRight className="size-4" />
                </button>
              )}
            </div>
          </article>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-border bg-card px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <button type="button" onClick={() => go(-1)} disabled={at === 0} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-muted font-semibold disabled:opacity-40">
            <ArrowLeft className="size-4" /> {F.prev}
          </button>
          <button type="button" onClick={() => (last ? onClose() : go(1))} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-go font-semibold text-white">
            {last ? F.done : F.next} {last ? <Check className="size-4" /> : <ArrowRight className="size-4" />}
          </button>
        </div>
      </div>
    </Overlay>
  );
}
