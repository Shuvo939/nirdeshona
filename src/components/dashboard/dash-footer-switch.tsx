"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The dashboard's footer for the part you are in: Studio, settings, the everyday work queues, or the rest. */
export function DashFooterSwitch({ main, studio, settings, work }: { main: ReactNode; studio: ReactNode; settings: ReactNode; work: ReactNode }) {
  const p = (usePathname() ?? "").replace(/^\/(bn|en)/, "");
  if (p.startsWith("/dashboard/studio")) return studio;
  if (p.startsWith("/dashboard/work")) return work;
  if (p.startsWith("/account")) return settings;
  return main;
}
