"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { handOver } from "@/lib/browser/draft";

/** On a job's circular: the CV Studio opens with this circular's words beside the person's CV. */
export function MatchLink({ to, text, className, children }: { to: string; text: string; className?: string; children: ReactNode }) {
  return <Link href={to} onClick={() => handOver("cv-job", { text })} className={className}>{children}</Link>;
}
