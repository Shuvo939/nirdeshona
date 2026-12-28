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

/** The tools that open beside the talk with Disha, and have an address of their own too. */
export const DESK_TOOLS = ["writing", "pdf", "quiz", "coach", "planner"] as const satisfies readonly ToolKey[];
export type DeskTool = (typeof DESK_TOOLS)[number];

/** Which tool an address on this site opens, and what it asks of it; null for any other page. */
export function deskOf(address: string): { tool: DeskTool; search: string } | null {
  const [path, search = ""] = address.split("#")[0].split("?");
  const at = path.replace(/^\/(bn|en)(?=\/)/, "").replace(/\/$/, "");
  const tool = DESK_TOOLS.find((k) => TOOLS[k].path === at);
  return tool ? { tool, search } : null;
}
