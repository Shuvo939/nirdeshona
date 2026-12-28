"use client";

import type { ReactNode } from "react";

import { stayHere } from "@/components/layout/nav-progress";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { TOOLS, type DeskTool } from "@/lib/study/tools";
import { href } from "@/lib/utils";

import { openSathi } from "./open-sathi";

/** A study tool, opened in Disha. In a new tab, or before the page is ready, it is the tool's own page. */
export function DeskLink({ lang, tool, className, children }: { lang: Locale; tool: DeskTool; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href(lang, TOOLS[tool].path)}
      className={className}
      data-tool={tool}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        stayHere();
        openSathi({ tool });
      }}
    >
      {children}
    </Link>
  );
}
