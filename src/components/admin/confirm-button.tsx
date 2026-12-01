"use client";

import { useState, useTransition, type ReactNode } from "react";

import { btnDanger, btnGhost } from "./ui";

/** Two-step button instead of window.confirm: click → "Sure?" → confirm. */
export function ConfirmButton({ onConfirm, children, confirmLabel = "Yes, do it", className }: { onConfirm: () => Promise<unknown>; children: ReactNode; confirmLabel?: string; className?: string }) {
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();
  if (!asking) {
    return (
      <button type="button" className={className ?? btnDanger} onClick={() => setAsking(true)}>
        {children}
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <button type="button" className={btnDanger} disabled={pending} onClick={() => start(async () => { await onConfirm(); setAsking(false); })}>
        {pending ? "…" : confirmLabel}
      </button>
      <button type="button" className={btnGhost} onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}
