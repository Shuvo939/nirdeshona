"use client";

import { X } from "@/components/icons";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Step = { title: string; text: string };
export type TourLabels = {
  label: string;
  next: string;
  back: string;
  skip: string;
  done: string;
  step: string;
  help: string;
  steps: Record<StepKey, Step>;
};

/**
 * Each step points at the first of its targets that is on screen (`data-tour="..."` in the header,
 * the phone tab bar and the member home). Steps whose targets are all hidden at this width are
 * dropped, so phones and laptops each get a tour that fits them. No target = a centred card.
 */
const STEPS = [
  { key: "intro", targets: [] },
  { key: "home", targets: ["me-nav"] },
  { key: "exams", targets: ["exams", "tab-study", "tab-exams"] },
  { key: "review", targets: ["tab-review"] },
  { key: "feed", targets: ["feed", "tab-feed"] },
  { key: "search", targets: ["search"] },
  { key: "bell", targets: ["bell"] },
  { key: "account", targets: ["account"] },
  { key: "interests", targets: ["interests"] },
  { key: "end", targets: [] },
] as const;
type StepKey = (typeof STEPS)[number]["key"];

const DONE_KEY = "nd.tour";
const PAD = 6;
const GAP = 12;

function visible(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
}

function targetOf(targets: readonly string[]): HTMLElement | null {
  for (const t of targets) {
    const el = Array.from(document.querySelectorAll(`[data-tour="${t}"]`)).find(visible);
    if (el) return el as HTMLElement;
  }
  return null;
}

/**
 * First-visit walkthrough of the member home: starts once per browser (localStorage), or again
 * whenever the URL carries `?tour` (the help centre links to that).
 */
export function GuidedTour({ labels, helpHref, locale }: { labels: TourLabels; helpHref: string; locale: Locale }) {
  const [steps, setSteps] = useState<(typeof STEPS)[number][] | null>(null);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [vw, setVw] = useState(0);
  const [vh, setVh] = useState(0);
  const primary = useRef<HTMLButtonElement>(null);

  // Start: on ?tour, or the first time. Wait a moment so the account part of the header is in.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).has("tour");
    let seen = true;
    try {
      seen = localStorage.getItem(DONE_KEY) === "done";
    } catch {}
    if (!asked && seen) return;
    const id = window.setTimeout(() => {
      setSteps(STEPS.filter((s) => s.targets.length === 0 || targetOf(s.targets)));
      setI(0);
    }, 1200);
    return () => window.clearTimeout(id);
  }, []);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(DONE_KEY, "done");
    } catch {}
    const url = new URL(window.location.href);
    if (url.searchParams.has("tour")) {
      url.searchParams.delete("tour");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    setSteps(null);
  }, []);

  const step = steps?.[i];

  // Follow the target: bring it into view, then track it through scrolling and resizing.
  useLayoutEffect(() => {
    if (!step) return;
    const el = targetOf(step.targets);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight - 80) el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setVw(window.innerWidth);
        setVh(window.innerHeight);
        setRect(el && visible(el) ? el.getBoundingClientRect() : null);
      });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step]);

  const last = steps ? i === steps.length - 1 : false;
  const go = useCallback(
    (d: number) => {
      if (!steps) return;
      const n = i + d;
      if (n >= steps.length) finish();
      else if (n >= 0) setI(n);
    },
    [i, steps, finish],
  );

  useEffect(() => {
    if (!step) return;
    primary.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, go, finish]);

  if (!steps || !step || !vw) return null;
  const s = labels.steps[step.key];

  // Card placement: under the target when there is room, otherwise above; centred without one.
  const w = Math.min(352, vw - 24);
  let style: React.CSSProperties;
  if (rect) {
    const left = Math.min(Math.max(rect.left + rect.width / 2 - w / 2, 12), vw - w - 12);
    const below = vh - rect.bottom > 230 || rect.top < 230;
    const tall = rect.height > vh * 0.35;
    style = tall && vw - rect.right > w + GAP * 3
      ? { left: rect.right + PAD + GAP, top: Math.min(Math.max(rect.top, 12), vh - 260), width: w }
      : below ? { left, top: Math.min(rect.bottom + PAD + GAP, vh - 200), width: w } : { left, bottom: vh - rect.top + PAD + GAP, width: w };
  } else {
    style = { left: (vw - w) / 2, top: Math.max(vh / 2 - 130, 16), width: w };
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] print:hidden" role="dialog" aria-modal="true" aria-label={labels.label}>
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-2xl ring-2 ring-white/90 transition-all duration-300 ease-out"
          style={{
            left: rect.left - PAD,
            top: rect.top - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)",
          }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-black/55" />
      )}
      <div className="absolute rounded-3xl bg-card p-5 text-card-foreground shadow-2xl transition-all duration-300 ease-out" style={style}>
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold text-muted-foreground">
            {labels.step.replace("{n}", formatNumber(i + 1, locale)).replace("{total}", formatNumber(steps.length, locale))}
          </p>
          <button type="button" onClick={finish} aria-label={labels.skip} className="-m-1.5 grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>
        <h2 className="mt-1 text-lg font-bold">{s.title}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{s.text}</p>
        {step.key === "end" && (
          <Link href={helpHref} onClick={finish} className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">
            {labels.help} →
          </Link>
        )}
        <div className="mt-4 flex items-center gap-3">
          <div className="flex flex-1 gap-1" aria-hidden>
            {steps.map((x, k) => (
              <span key={x.key} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-5 bg-foreground" : "w-1.5 bg-foreground/20")} />
            ))}
          </div>
          {i > 0 && !last && (
            <button type="button" onClick={() => go(-1)} className="rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground">
              {labels.back}
            </button>
          )}
          <button
            ref={primary}
            type="button"
            onClick={() => go(1)}
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            {last ? labels.done : labels.next}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
