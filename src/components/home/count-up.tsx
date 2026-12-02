"use client";

import { useEffect, useRef, useState } from "react";

const bnDigits = "০১২৩৪৫৬৭৮৯";

/** Counts up once when scrolled into view (respects reduced motion). */
export function CountUp({ value, locale }: { value: number; locale: string }) {
  const [n, setN] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / 1100);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      setN(0);
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  const text = String(n);
  return <span ref={ref}>{locale === "bn" ? text.replace(/\d/g, (d) => bnDigits[Number(d)]) : text}</span>;
}
