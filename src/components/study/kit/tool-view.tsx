"use client";

import dynamic from "next/dynamic";

import { coachText } from "@/lib/i18n/coach";
import { plannerText } from "@/lib/i18n/planner";
import type { DeskData } from "@/lib/study/desk";
import { TOOLS } from "@/lib/study/tools";

import { GuestNote } from "./guest-note";

// Each tool is its own download: Disha brings only the one that is opened.
const PdfTool = dynamic(() => import("../pdf/pdf-tool").then((m) => m.PdfTool));
const PdfRun = dynamic(() => import("../pdf/run").then((m) => m.PdfRun));
const QuizTool = dynamic(() => import("../quiz/quiz-tool").then((m) => m.QuizTool));
const WritingTool = dynamic(() => import("../writing/writing-tool").then((m) => m.WritingTool));
const CoachView = dynamic(() => import("../coach/view").then((m) => m.CoachView));
const Planner = dynamic(() => import("../planner/planner").then((m) => m.Planner));

/** A study tool with what it starts with: the same on its own page and beside Disha. */
export function ToolView({ data }: { data: DeskData }) {
  switch (data.tool) {
    case "pdf":
      return data.run ? <PdfRun key={data.run.id} lang={data.props.lang} run={data.run} /> : <PdfTool {...data.props} />;
    case "quiz":
      return <QuizTool key={data.props.run?.id ?? "new"} {...data.props} />;
    case "writing":
      return <WritingTool key={data.props.run?.id ?? "new"} {...data.props} />;
    case "coach": {
      const G = coachText(data.props.lang).guest;
      return (
        <>
          {"details" in data.props && <GuestNote lang={data.props.lang} title={G.title} text={G.text} login={G.login} next={TOOLS.coach.path} />}
          <CoachView {...data.props} />
        </>
      );
    }
    case "planner": {
      const G = plannerText(data.props.lang).guest;
      return (
        <>
          {"sample" in data.props && <GuestNote lang={data.props.lang} title={G.title} text={G.text} login={G.login} next={TOOLS.planner.path} />}
          <Planner {...data.props} />
        </>
      );
    }
  }
}
