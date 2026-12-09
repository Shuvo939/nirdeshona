"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const W = 1123;
const H = 794;

/** The fixed 1123×794 certificate sheet shrunk to the width of its box (a live thumbnail). */
export function CertificateThumb({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / W);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ aspectRatio: `${W} / ${H}` }} aria-hidden>
      {scale > 0 && (
        <div className="pointer-events-none absolute left-0 top-0 select-none" style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          {children}
        </div>
      )}
    </div>
  );
}
