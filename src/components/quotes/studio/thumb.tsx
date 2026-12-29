"use client";

import { useEffect, useRef, useState } from "react";

import { SIZES, type Design } from "@/lib/quotes/studio/catalog";
import { cn } from "@/lib/utils";

import { drawDesign, fontOf, loadFont, type DrawOptions, type PictureQuote } from "./draw";

/*
 * The choices, drawn small with the quote itself. One at a time and only those in sight: a cheap phone must
 * keep answering the finger while they appear.
 */
let line: Promise<unknown> = Promise.resolve();
function queue(job: () => Promise<unknown>) {
  line = line.then(job, job).then(() => new Promise((r) => setTimeout(r, 0)));
}

function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setSeen(true), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen] as const;
}

export function Thumb({ q, d, own, className }: { q: PictureQuote; d: Design; own?: DrawOptions["own"]; className?: string }) {
  const [ref, seen] = useSeen<HTMLCanvasElement>();
  const [W, H] = SIZES[d.size];
  const key = JSON.stringify([d, q.text]);
  const now = useRef(key);
  useEffect(() => {
    now.current = key;
    if (!seen) return;
    // Quick changes (a slider, a drag) are waited out.
    const t = setTimeout(() => queue(async () => {
      const to = ref.current;
      if (!to || now.current !== key) return;
      const c = document.createElement("canvas");
      await drawDesign(c, q, d, { k: 216 / W, small: true, own }).catch(() => null);
      if (now.current !== key) return;
      to.width = c.width;
      to.height = c.height;
      to.getContext("2d")?.drawImage(c, 0, 0);
      to.dataset.ready = "1";
    }), 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the quote and the design
  }, [key, seen, own]);
  return <canvas ref={ref} aria-hidden width={W / 5} height={H / 5} className={cn("block w-full bg-muted", className)} />;
}

/** A font in its own letters, with the first words of the quote. */
export function FontSample({ id, text }: { id: string; text: string }) {
  const [ref, seen] = useSeen<HTMLSpanElement>();
  const [ready, setReady] = useState(false);
  const f = fontOf(id);
  useEffect(() => {
    if (seen) void loadFont(f).then(() => setReady(true)).catch(() => undefined);
  }, [seen, f]);
  return (
    <span ref={ref} aria-hidden className={cn("block h-9 overflow-hidden whitespace-nowrap text-[1.3rem] leading-9 [mask-image:linear-gradient(to_right,#000_82%,transparent)] transition-opacity", !ready && "opacity-0")} style={{ fontFamily: `"${f.family}", ${f.pair ? `"${fontOf(f.pair).family}", ` : ""}"Hind Siliguri", sans-serif`, fontWeight: f.weight, zoom: f.scale }}>
      {text}
    </span>
  );
}
