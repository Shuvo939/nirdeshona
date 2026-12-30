import { kitContent } from "./all";
import type { KitId } from "./kit";
import { learnerSummary } from "./learner";

/** A learner's progress in a course of the kit. */
export async function kitSummaryOf(id: KitId, userId: string) {
  return learnerSummary(await kitContent(id), userId);
}
