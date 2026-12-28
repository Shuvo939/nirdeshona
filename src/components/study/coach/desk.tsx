"use client";

import { coachText } from "@/lib/i18n/coach";
import type { DeskData } from "@/lib/study/desk";
import { TOOLS } from "@/lib/study/tools";

import { GuestNote } from "../kit/guest-note";
import { CoachView } from "./view";

/** The tool with what it starts with: on its own page, and beside Disha (kit/tool-view.tsx). */
export function CoachDesk({ data }: { data: DeskData<"coach"> }) {
  const G = coachText(data.props.lang).guest;
  return (
    <>
      {"details" in data.props && <GuestNote lang={data.props.lang} title={G.title} text={G.text} login={G.login} next={TOOLS.coach.path} />}
      <CoachView {...data.props} />
    </>
  );
}
