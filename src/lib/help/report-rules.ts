/* Reports on Disha's answers: the reasons, and what may be sent (pure, for the browser too). */
import { stripPersonal } from "./agent-core";

export const REASONS = ["wrong", "misread", "incomplete", "language", "link", "harmful", "other"] as const;
export type Reason = (typeof REASONS)[number];
/** Set by the site itself: an answer several people found unhelpful. */
export const AUTO_REASON = "unhelpful_twice";

const NAMES: Record<string, string> = { wrong: "Wrong facts", misread: "Missed the question", incomplete: "Incomplete", language: "Language", link: "Broken link", harmful: "Offensive or harmful", other: "Something else", [AUTO_REASON]: "Two people found it unhelpful" };
/** In the admin. */
export const reasonName = (r: string) => NAMES[r] ?? r;

export const REPORT_STATUS = ["new", "looking", "fixed", "rejected"] as const;
export type ReportStatus = (typeof REPORT_STATUS)[number];

/** Goes to the top of the list and alerts the team at once. */
export const isSevere = (reason: string) => reason === "harmful";

/** Two people (not one person twice) take an AI answer out of use until an editor has looked. */
export const HIDE_AFTER = 2;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Personal details and the reader's own name out of what is kept. */
export function cleanReport(text: string, name: string | null, max: number): string {
  let out = stripPersonal(text);
  for (const part of (name ?? "").split(/\s+/).filter((p) => p.length >= 3)) out = out.replace(new RegExp(`(?<![\\p{L}\\p{M}])${escape(part)}(?![\\p{L}])`, "giu"), "[name]");
  return out.trim().slice(0, max);
}

/** Where a question was asked, without anything about a person in the address ("/u/<name>" is just "/u"). */
export function pageOf(path: string | undefined): string | null {
  const parts = (path ?? "").split(/[?#]/)[0]!.split("/").filter(Boolean);
  if (parts[0] === "bn" || parts[0] === "en") parts.shift();
  if (!parts.length) return path ? "/" : null;
  const open = ["ict", "blog", "help", "docs", "courses", "exams", "study", "tools", "pricing", "community", "dashboard"].includes(parts[0]!);
  return `/${parts
    .slice(0, open ? 3 : 1)
    .map((p) => (/^[0-9a-f-]{20,}$/i.test(p) ? ":id" : p))
    .join("/")}`.slice(0, 120);
}
