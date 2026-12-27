import { Bookmark, CalendarCheck, ChartNoAxesColumn, FileText, ListChecks, PenLine, Shuffle, Sparkles, Target } from "@/components/icons";
import { TOOLS, type ToolKey } from "@/lib/study/tools";
import { cn } from "@/lib/utils";

const ICON = { tutor: Sparkles, writing: PenLine, pdf: FileText, quiz: ListChecks, coach: Target, planner: CalendarCheck, practice: Shuffle, saved: Bookmark, results: ChartNoAxesColumn } satisfies Record<ToolKey, unknown>;

/** A tool's tile: its own colour and drawing. */
export function ToolIcon({ tool, className }: { tool: ToolKey; className?: string }) {
  const Icon = ICON[tool];
  return (
    <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", TOOLS[tool].tint, className)}>
      <Icon className="size-[45%]" />
    </span>
  );
}
