"use client";

import { useEffect, type ReactNode } from "react";

import { openSathi } from "@/components/help/open-sathi";

/**
 * Opens Disha's chat popup from anywhere (no page change; Disha has no page of its own). With a
 * `question`, it is sent as the first message. `onOpen` runs too (e.g. to close a search dialog).
 */
export function SathiLink({ className, label, icon, question, onOpen, children }: { className?: string; label?: string; icon?: ReactNode; question?: string; onOpen?: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openSathi(question);
      }}
      className={className}
    >
      {children ?? (
        <>
          {icon} {label}
        </>
      )}
    </button>
  );
}

/** Old /help/ask links land on /help?sathi=…: open the popup once, then tidy the address. */
export function SathiFromQuery() {
  useEffect(() => {
    const u = new URL(window.location.href);
    const v = u.searchParams.get("sathi");
    if (v === null) return;
    u.searchParams.delete("sathi");
    window.history.replaceState(window.history.state, "", u.pathname + (u.search || "") + u.hash);
    // Not cleared on unmount: the address is already tidy, so a second run would find nothing.
    setTimeout(() => openSathi(v && v !== "1" ? { question: v, fresh: true } : undefined), 0);
  }, []);
  return null;
}
