"use client";

import { useEffect } from "react";

/*
 * Real-user speed (Core Web Vitals) from each visit: LCP, INP, CLS, FCP, TTFB. The small
 * web-vitals library loads only after the page has loaded and the browser is idle, so it never
 * competes with the page. Metrics are sent when the visitor hides the tab or leaves
 * (sendBeacon), to /api/vitals, which cf-worker-entry.mjs writes to Analytics Engine.
 * Sent: the path with ids replaced, language, connection type, phone or desktop. No user id,
 * no query string, nothing typed. The path is the page the visit started on (client navigations
 * after it are not separate page loads).
 */

type Metric = { name: string; value: number; rating: string; navigationType?: string };

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

export function WebVitals() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.sendBeacon) return;
    const queue: Metric[] = [];
    const path = location.pathname.replace(UUID, ":id").replace(/\/\d+(?=\/|$)/g, "/:n").slice(0, 120);
    const conn = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType ?? "";
    const device = matchMedia("(max-width: 767px)").matches ? "phone" : "desktop";
    const flush = () => {
      if (!queue.length) return;
      const body = JSON.stringify({ p: path, c: conn, d: device, m: queue.splice(0).map((m) => [m.name, Math.round(m.value * 1000) / 1000, m.rating, m.navigationType ?? ""]) });
      try {
        navigator.sendBeacon("/api/vitals", new Blob([body], { type: "application/json" }));
      } catch {
        /* never break the page */
      }
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    const start = () =>
      import("web-vitals")
        .then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
          const add = (m: Metric) => queue.push(m);
          onLCP(add);
          onINP(add);
          onCLS(add);
          onFCP(add);
          onTTFB(add);
          // After web-vitals' own listeners, so CLS and INP have their final values when we send.
          addEventListener("visibilitychange", onHide);
          addEventListener("pagehide", flush);
        })
        .catch(() => {});
    const idle = (cb: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(cb, { timeout: 4000 }) : setTimeout(cb, 1500));
    if (document.readyState === "complete") idle(start);
    else addEventListener("load", () => idle(start), { once: true });
    return () => {
      removeEventListener("visibilitychange", onHide);
      removeEventListener("pagehide", flush);
      flush();
    };
  }, []);
  return null;
}
