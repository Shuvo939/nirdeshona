import type { ReactNode } from "react";

import { lockedPage } from "@/lib/course-kit/access";
import type { KitContent } from "@/lib/course-kit/content";
import type { ProTool } from "@/lib/courses/access-rules";
import type { Locale } from "@/lib/i18n/config";

import { partOf } from "./parts";
import { ProGate, ToolDoor } from "./pro-gate";

/**
 * A tool of the course (labs, challenges, playground, tests, tutor) that staff can make Pro. The page is made knowing whether it is:
 * a free tool stays open when the learner's own state can't be read, a Pro one stays shut. Facts that can't be read fail the page (the last good copy stays).
 * What is inside reaches the browser either way: only for tools whose code is public anyway. Text or answers go through PartGate.
 */
export async function ToolGate({ course, tool, locale, children }: { course: KitContent; tool: ProTool; locale: Locale; children: ReactNode }) {
  const { locked } = await lockedPage(course, { tool });
  return (
    <ToolDoor tool={tool} pro={locked} locale={locale}>
      {children}
    </ToolDoor>
  );
}

/** A part that can be Pro (its name: parts.tsx), shown in the page only when it is open to everyone. `teaser`: what a Pro part shows of itself first. */
export async function PartGate({ course, part, locale, title, teaser }: { course: KitContent; part: string; locale: Locale; title?: string; teaser?: ReactNode }) {
  const p = await partOf(course, part);
  if (!p) return null;
  const { locked, course: row } = await lockedPage(course, p.ask);
  return locked ? <ProGate part={part} locale={locale} title={title} teaser={teaser ?? null} /> : <>{await p.view(locale, { course: row, tier: "free" })}</>;
}
