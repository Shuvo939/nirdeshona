"use client";

import type { DeskData } from "@/lib/study/desk";

import { WritingTool } from "./writing-tool";

/** The tool with what it starts with: on its own page, and beside Disha (kit/tool-view.tsx). */
export function WritingDesk({ data }: { data: DeskData<"writing"> }) {
  return <WritingTool key={data.props.run?.id ?? "new"} {...data.props} />;
}
