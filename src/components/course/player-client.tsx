"use client";

import { Pin, PinOff, Search } from "@/components/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const store = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

/**
 * Search box over the (server-rendered) curriculum: hides lessons whose title doesn't match and
 * modules left empty. Works on the DOM, so the list itself stays a server component.
 */
export function CurriculumSearch({ placeholder, empty, children }: { placeholder: string; empty: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [none, setNone] = useState(false);
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const needle = q.trim().toLowerCase();
    let shown = 0;
    root.querySelectorAll<HTMLElement>("[data-module]").forEach((m) => {
      let inModule = 0;
      m.querySelectorAll<HTMLElement>("[data-lesson]").forEach((li) => {
        const hit = !needle || (li.dataset.lesson ?? "").toLowerCase().includes(needle);
        li.hidden = !hit;
        if (hit) inModule++;
      });
      m.hidden = inModule === 0;
      if (needle && inModule && m instanceof HTMLDetailsElement) m.open = true;
      shown += inModule;
    });
    setNone(shown === 0);
  }, [q]);
  return (
    <div ref={box}>
      <label className="sticky top-0 z-10 flex lg:-top-4 items-center gap-2 border-b border-border bg-card px-4 py-2.5">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none" />
      </label>
      {children}
      {none && <p className="px-4 py-6 text-center text-sm text-muted-foreground">{empty}</p>}
    </div>
  );
}

/**
 * Lesson video: resumes where the learner stopped (YouTube through its player messages, files
 * natively), playback speed for files, and an optional "pin on top" while reading the notes.
 */
export function LessonVideo({
  kind,
  src,
  title,
  lessonId,
  labels,
}: {
  kind: "iframe" | "file";
  src: string;
  title: string;
  lessonId: string;
  labels: { pin: string; unpin: string; resumed: string; speed: string };
}) {
  const key = `nd.vpos:${lessonId}`;
  const [start, setStart] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const [rate, setRate] = useState(1);
  const frame = useRef<HTMLIFrameElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const youtube = kind === "iframe" && src.includes("youtube");

  useEffect(() => {
    const v = Number(store.get(key) ?? 0);
    queueMicrotask(() => setStart(v > 15 ? Math.floor(v) : 0));
  }, [key]);

  // YouTube: listen to the player's own progress messages and remember the position.
  useEffect(() => {
    if (!youtube) return;
    let last = 0;
    const onMsg = (e: MessageEvent) => {
      if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname) || typeof e.data !== "string") return;
      try {
        const d = JSON.parse(e.data) as { event?: string; info?: { currentTime?: number; duration?: number } };
        const t = d.info?.currentTime;
        if (d.event === "infoDelivery" && typeof t === "number" && Math.abs(t - last) > 4) {
          last = t;
          const end = d.info?.duration ?? 0;
          store.set(key, String(end && t > end - 20 ? 0 : t));
        }
      } catch {}
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [youtube, key]);

  const iframeSrc = start === null ? null : youtube ? `${src}&enablejsapi=1&start=${start}` : src;
  const ask = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: lessonId, channel: "widget" }), "*");

  return (
    <div className={cn("flex flex-col gap-2", pinned && "sticky top-[7.6rem] z-20")}>
      {kind === "iframe" ? (
        <div className="aspect-video overflow-hidden rounded-3xl border border-border bg-black shadow-soft">
          {iframeSrc && (
            <iframe
              ref={frame}
              src={iframeSrc}
              title={title}
              onLoad={ask}
              className="size-full"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}
        </div>
      ) : (
        <video
          ref={video}
          src={src}
          controls
          preload="metadata"
          onLoadedMetadata={(e) => {
            if (start) e.currentTarget.currentTime = start;
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (Math.floor(v.currentTime) % 5 === 0) store.set(key, String(v.duration && v.currentTime > v.duration - 20 ? 0 : v.currentTime));
          }}
          className="aspect-video w-full rounded-3xl border border-border bg-black shadow-soft"
        />
      )}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {!!start && <span className="text-xs text-muted-foreground">{labels.resumed}</span>}
        <span className="flex-1" />
        {kind === "file" && (
          <span className="inline-flex items-center gap-1" role="group" aria-label={labels.speed}>
            {[0.75, 1, 1.25, 1.5, 2].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRate(r);
                  if (video.current) video.current.playbackRate = r;
                }}
                aria-pressed={rate === r}
                className={cn("min-h-9 rounded-full border px-2.5 text-xs font-semibold", rate === r ? "border-primary bg-secondary text-primary" : "border-border bg-card")}
              >
                {r}×
              </button>
            ))}
          </span>
        )}
        <button type="button" onClick={() => setPinned((p) => !p)} aria-pressed={pinned} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold">
          {pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />} {pinned ? labels.unpin : labels.pin}
        </button>
      </div>
    </div>
  );
}
