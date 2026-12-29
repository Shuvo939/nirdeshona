import { kitContent } from "./all";
import type { KitId } from "./kit";
import { kitSummary } from "./store";

/** A learner's progress in a course of the kit; HSC ICT keeps its own tables. */
export async function kitSummaryOf(id: KitId, userId: string) {
  if (id === "ict") return (await import("@/lib/ict/progress")).ictSummary(userId);
  return kitSummary(await kitContent(id), userId);
}
