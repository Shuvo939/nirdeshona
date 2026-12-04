"use client";

import { useEffect } from "react";

/**
 * Tells the server this page was really opened (by a browser that runs JavaScript).
 * The server decides whether it's a new unique view; this only avoids repeating the
 * beacon in the same tab on the same day.
 */
export function ViewBeacon({ type, id }: { type: "article"; id: string }) {
  useEffect(() => {
    if (navigator.webdriver) return;
    const key = `nd.v:${type}:${id}:${new Date().toDateString()}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    fetch("/api/view", {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type, id }),
    }).catch(() => {});
  }, [type, id]);
  return null;
}
