"use client";

import { Check, Flag, Play, X } from "@/components/icons";
import { Suspense, useEffect, useRef, useState } from "react";

import { check } from "@/lib/exercises/check";
import { formatNumber } from "@/lib/i18n/config";
import type { Result, VideoData } from "@/lib/exercises/model";
import { cn } from "@/lib/utils";

import { BLOCKS } from "../registry";
import type { BlockProps } from "../types";
import { SetBlock } from "./set";

const BN = "০১২৩৪৫৬৭৮৯";
export function clock(sec: number, locale: "bn" | "en") {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = String(sec % 60).padStart(2, "0");
  const t = h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
  return locale === "bn" ? t.replace(/\d/g, (d) => BN[Number(d)]) : t;
}

/**
 * Interactive video: a YouTube video that pauses at set times for a question.
 * Talks to the player over postMessage (no YouTube script on the page). The questions are also
 * listed under the video, so the block still works if the video cannot play.
 */
export function VideoBlock(p: BlockProps<"video">) {
  const { view, response, onChange, onComplete, result, labels, locale, settings, data, id } = p;
  const items = view.items;
  const answers = response?.answers ?? items.map(() => null);
  const full = data as VideoData | undefined;
  const perQuestion = !!full && !settings.checkAtEnd && settings.feedback !== "reveal";
  const frame = useRef<HTMLIFrameElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [checked, setChecked] = useState<(Result | null)[]>(() => items.map(() => null));
  // Checkpoints already shown (answered or skipped), so the video does not stop there again.
  const passed = useRef<Set<number>>(new Set());

  const send = (func: string, args: unknown[] = []) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      try {
        const d = JSON.parse(e.data) as { event?: string; info?: { currentTime?: number } };
        const t = d.info?.currentTime;
        if (d.event !== "infoDelivery" || typeof t !== "number") return;
        const k = view.at.findIndex((at, i) => !passed.current.has(i) && t >= at && t < at + 3);
        if (k >= 0) {
          passed.current.add(k);
          frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*");
          setActive(k);
        }
      } catch {
        /* not a player message */
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [view.at]);

  if (result?.items) return <SetBlock {...(p as unknown as BlockProps<"set">)} view={{ items }} />;

  const setAnswer = (k: number, a: unknown) => onChange({ answers: answers.map((x, j) => (j === k ? a : x)) });
  const open = (k: number) => {
    passed.current.add(k);
    send("pauseVideo");
    setActive(k);
  };
  const resume = () => {
    setActive(null);
    send("playVideo");
  };
  const checkThis = (k: number) => {
    const child = full!.items[k];
    const r = check(child.kind, child.data as never, answers[k] as never, settings);
    setChecked((c) => c.map((x, j) => (j === k ? r : x)));
  };
  const answered = answers.filter((a) => a != null).length;

  const it = active === null ? null : items[active];
  const Block = it ? BLOCKS[it.kind] : null;
  const mine = active === null ? null : checked[active];
  const src = `https://www.youtube-nocookie.com/embed/${view.youtube}?rel=0&enablejsapi=1&playsinline=1`;

  return (
    <div className="flex flex-col gap-4">
      <div className="aspect-video overflow-hidden rounded-2xl bg-black">
        <iframe
          ref={frame}
          src={src}
          title={labels.question}
          onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id, channel: "widget" }), "*")}
          className="size-full"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>

      {it && Block && active !== null ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-4">
          <p className="text-sm font-semibold text-muted-foreground">{labels.videoAt.replace("{time}", clock(view.at[active], locale))}</p>
          <Suspense fallback={<div className="h-24 animate-pulse rounded-2xl bg-muted" />}>
            <Block
              key={active}
              {...p}
              view={it.view}
              data={full?.items[active]?.data}
              response={answers[active] as never}
              onChange={(a: unknown) => setAnswer(active, a)}
              onComplete={(a: unknown) => setAnswer(active, a)}
              result={mine}
              showSolution={!!mine && settings.showSolution}
              locked={!!mine}
            />
          </Suspense>
          {mine && (
            <p className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold", mine.correct ? "bg-success-soft text-success" : mine.score > 0 ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger")}>
              {mine.correct ? <Check className="size-4" /> : <X className="size-4" />}
              {mine.correct ? labels.correct : mine.score > 0 ? labels.partly : labels.wrong}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
            {!mine && answers[active] == null && (
              <button type="button" onClick={resume} className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted">
                {labels.videoSkip}
              </button>
            )}
            {perQuestion && !mine && (
              <button type="button" disabled={answers[active] == null} onClick={() => checkThis(active)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-4 text-sm font-semibold text-primary disabled:opacity-50">
                <Check className="size-4" /> {labels.check}
              </button>
            )}
            {(mine || (!perQuestion && answers[active] != null)) && (
              <button type="button" onClick={resume} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-brand-deep">
                <Play className="size-4" /> {labels.videoContinue}
              </button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{labels.videoHint}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <ol className="flex flex-wrap gap-2">
          {items.map((_, k) => (
            <li key={k}>
              <button
                type="button"
                onClick={() => open(k)}
                aria-current={active === k}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold tabular-nums",
                  checked[k] ? (checked[k]!.correct ? "bg-success-soft text-success" : "bg-danger-soft text-danger") : answers[k] != null ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:bg-muted/70",
                  active === k && "ring-2 ring-primary",
                )}
              >
                <Play className="size-3" /> {clock(view.at[k], locale)}
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          disabled={answered === 0}
          onClick={() => onComplete({ answers })}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-brand-deep disabled:opacity-50"
        >
          <Flag className="size-4" /> {answered === items.length ? labels.finish : `${labels.finish} (${formatNumber(answered, locale)}/${formatNumber(items.length, locale)})`}
        </button>
      </div>
    </div>
  );
}
