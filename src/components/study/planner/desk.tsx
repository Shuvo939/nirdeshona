"use client";

import { plannerText } from "@/lib/i18n/planner";
import type { DeskData } from "@/lib/study/desk";
import { TOOLS } from "@/lib/study/tools";

import { GuestNote } from "../kit/guest-note";
import { Planner } from "./planner";

/** The tool with what it starts with: on its own page, and beside Disha (kit/tool-view.tsx). */
export function PlannerDesk({ data }: { data: DeskData<"planner"> }) {
  const G = plannerText(data.props.lang).guest;
  return (
    <>
      {"sample" in data.props && <GuestNote lang={data.props.lang} title={G.title} text={G.text} login={G.login} next={TOOLS.planner.path} />}
      <Planner {...data.props} />
    </>
  );
}
