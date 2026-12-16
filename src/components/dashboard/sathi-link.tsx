"use client";

import type { ReactNode } from "react";

import { openSathi } from "@/components/help/sathi-dock";

/** Opens Sathi's popup from anywhere (no page change). */
export function SathiLink({ className, label, icon }: { className?: string; label: string; icon?: ReactNode }) {
  return (
    <button type="button" onClick={() => openSathi()} className={className}>
      {icon} {label}
    </button>
  );
}
