"use client";

import dynamic from "next/dynamic";

import type { DeskData } from "@/lib/study/desk";

// Each tool is its own download: Disha brings only the one that is opened. The tools' own pages import theirs
// directly, so a tap right after the page shows is never lost.
const PdfDesk = dynamic(() => import("../pdf/desk").then((m) => m.PdfDesk));
const QuizDesk = dynamic(() => import("../quiz/desk").then((m) => m.QuizDesk));
const WritingDesk = dynamic(() => import("../writing/desk").then((m) => m.WritingDesk));
const CoachDesk = dynamic(() => import("../coach/desk").then((m) => m.CoachDesk));
const PlannerDesk = dynamic(() => import("../planner/desk").then((m) => m.PlannerDesk));

/** A study tool beside Disha. */
export function ToolView({ data }: { data: DeskData }) {
  switch (data.tool) {
    case "pdf":
      return <PdfDesk data={data} />;
    case "quiz":
      return <QuizDesk data={data} />;
    case "writing":
      return <WritingDesk data={data} />;
    case "coach":
      return <CoachDesk data={data} />;
    case "planner":
      return <PlannerDesk data={data} />;
  }
}
