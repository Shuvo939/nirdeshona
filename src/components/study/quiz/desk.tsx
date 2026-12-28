"use client";

import type { DeskData } from "@/lib/study/desk";

import { QuizTool } from "./quiz-tool";

/** The tool with what it starts with: on its own page, and beside Disha (kit/tool-view.tsx). */
export function QuizDesk({ data }: { data: DeskData<"quiz"> }) {
  return <QuizTool key={data.props.run?.id ?? "new"} {...data.props} />;
}
