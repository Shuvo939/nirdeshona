import type { TutorMode } from "@/lib/ict/tutor-rules";

/** What a button on the page hands to Disha. `draft`: the question waits in the box instead of being sent. */
export type DishaAsk = { question?: string; draft?: boolean; mode?: TutorMode; code?: string; lang?: string; output?: string; lesson?: string };

/** Open Disha's chat from anywhere (it is a chat in the chat dock): `openSathi("optional question")`. */
export function openSathi(ask?: string | DishaAsk) {
  window.dispatchEvent(new CustomEvent<DishaAsk>("nd:sathi", { detail: typeof ask === "string" ? { question: ask } : (ask ?? {}) }));
}
