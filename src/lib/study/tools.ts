/* The nine practice tools: one colour and place each, the same on the study page and inside (icons: components/study/kit/tool-icon.tsx). */

export const TOOLS = {
  tutor: { path: "/study/tutor", tint: "tint-violet" },
  writing: { path: "/study/writing", tint: "tint-rose" },
  pdf: { path: "/study/pdf", tint: "tint-amber" },
  quiz: { path: "/study/quiz-maker", tint: "tint-green" },
  coach: { path: "/study/coach", tint: "tint-blue" },
  planner: { path: "/study/planner", tint: "tint-teal" },
  practice: { path: "/exams/practice", tint: "tint-violet" },
  saved: { path: "/dashboard/saved?tab=questions", tint: "tint-rose" },
  results: { path: "/dashboard/results", tint: "tint-blue" },
} as const;
export type ToolKey = keyof typeof TOOLS;
export const TOOL_KEYS = Object.keys(TOOLS) as ToolKey[];
