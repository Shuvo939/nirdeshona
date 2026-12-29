import type { TutorMode } from "@/lib/ict/tutor-rules";
import type { DeskTool } from "@/lib/study/tools";

/** What a button on the page hands to Disha. `draft`: the question waits in the box instead of being sent. `tool`: a study tool opens beside the talk. */
export type DishaAsk = { question?: string; draft?: boolean; mode?: TutorMode; code?: string; lang?: string; output?: string; lesson?: string; tool?: DeskTool; /** Asked again because its answer was corrected: from the server, not from what this device loaded earlier. */ fresh?: boolean };

let waiting: DishaAsk | null = null;

/** Open Disha's chat from anywhere (it is a chat in the chat dock): `openSathi("optional question")`. Asked before the dock is ready, it waits. */
export function openSathi(ask?: string | DishaAsk) {
  const detail = typeof ask === "string" ? { question: ask } : (ask ?? {});
  // The dock marks the event as handled (preventDefault).
  waiting = window.dispatchEvent(new CustomEvent<DishaAsk>("nd:sathi", { detail, cancelable: true })) ? detail : null;
}

/** The dock, once listening: what was asked for before it was ready. */
export function takeWaiting() {
  const w = waiting;
  waiting = null;
  return w;
}
