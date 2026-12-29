"use client";

import { openPanel, type PanelKind } from "@/components/course/panel-store";

import { openCourseNotes } from "./course-notes-sheet";
import { openLessonQa } from "./lesson-extras";
import { useCourseMe } from "./me";

/**
 * Open the course's Q&A, notes or announcements. Admin → Settings → "Course Q&A and notes in a popup" = 0
 * brings the old way back: the section under the lesson and the read-only notes sheet.
 */
export function useCourseTalk() {
  const { course } = useCourseMe();
  const old = course?.popup === false;
  return { old, open: (kind: PanelKind) => (old && kind === "qa" ? openLessonQa() : old && kind === "notes" ? openCourseNotes() : openPanel(kind)) };
}
