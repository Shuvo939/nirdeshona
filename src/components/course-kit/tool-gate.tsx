import type { ReactNode } from "react";

import { kitCourse, kitToolVerdict } from "@/lib/course-kit/access";
import type { KitContent } from "@/lib/course-kit/content";
import type { ProTool } from "@/lib/courses/access-rules";
import type { Locale } from "@/lib/i18n/config";

import { ToolDoor } from "./pro-gate";

/**
 * A tool of the course (labs, challenges, playground, tests, tutor) that staff can make Pro. The page is made knowing whether it is:
 * a free tool stays open when the learner's own state can't be read, a Pro one stays shut. Facts that can't be read fail the page (the last good copy stays).
 */
export async function ToolGate({ course, tool, locale, children }: { course: KitContent; tool: ProTool; locale: Locale; children: ReactNode }) {
  const open = kitToolVerdict(await kitCourse(course), tool, "free");
  if (open === "unknown") throw new Error(`${course.kit.id}: who may use ${tool} is not known`);
  return (
    <ToolDoor tool={tool} pro={open === "pro"} locale={locale}>
      {children}
    </ToolDoor>
  );
}
