"use client";

import { usePathname } from "next/navigation";

import { ArticleSkeleton, ColumnSkeleton, DashboardSkeleton, DashPageSkeleton, ExamsSkeleton, FormSkeleton, QuestionSkeleton, LessonSkeleton, SectionSkeleton, StudySkeleton, StudyToolSkeleton, ToolSkeleton, ToolsSkeleton } from "./skeleton";

const usePath = () => (usePathname() ?? "").replace(/^\/(bn|en)(?=\/|$)/, "").replace(/\/$/, "");

/*
 * One loading.tsx covers every page below it, and a second one deeper down would only appear after the
 * first. So where the pages below differ, the address picks the shape.
 */

export function DashRouteSkeleton() {
  const [page = "", sub] = usePath().replace(/^\/dashboard\/?/, "").split("/");
  if (page === "") return <DashboardSkeleton />;
  if (page === "studio" && sub) return <DashPageSkeleton rows={5} />;
  if (["courses", "results", "studio"].includes(page)) return <DashPageSkeleton tiles columns={2} />;
  if (page === "points") return <DashPageSkeleton tiles />;
  if (["saved", "certificates"].includes(page)) return <DashPageSkeleton columns={2} />;
  if (page === "plan") return <DashPageSkeleton panels />;
  if (["notifications", "comments", "trash", "review"].includes(page)) return <DashPageSkeleton width="max-w-3xl" />;
  return <DashPageSkeleton />;
}

export function ExamsRouteSkeleton() {
  const path = usePath();
  if (path === "/exams/practice") return <FormSkeleton />;
  if (path === "/exams/join") return <ColumnSkeleton width="max-w-2xl" rows={2} />;
  return <ExamsSkeleton />;
}

export function ToolsRouteSkeleton() {
  return usePath() === "/tools" ? <ToolsSkeleton /> : <ToolSkeleton />;
}

/** /documents and /documents/x are lists; /documents/x/y is an article. */
export function SectionRouteSkeleton() {
  return usePath().split("/").length > 3 ? <ArticleSkeleton /> : <SectionSkeleton />;
}

export function LessonRouteSkeleton() {
  return usePath().includes("/quiz/") ? <QuestionSkeleton /> : <LessonSkeleton />;
}

/** /study is the hub; most of the tools below it share one frame. */
export function StudyRouteSkeleton() {
  return /^\/study\/(?!tutor)/.test(usePath()) ? <StudyToolSkeleton /> : <StudySkeleton />;
}
