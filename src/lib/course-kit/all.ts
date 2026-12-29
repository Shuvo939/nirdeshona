import type { KitContent } from "./content";
import type { KitId } from "./kit";

/** A course's content by its id, loaded when it is asked for (for the server only). */
export async function kitContent(id: KitId): Promise<KitContent> {
  if (id === "ict") return (await import("@/lib/ict/kit")).ICT;
  return (await import("@/lib/eng2/kit")).ENG2;
}
