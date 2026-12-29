import { kitContent } from "./all";
import type { KitContent } from "./content";
import { isKitId } from "./kit";

/** The course named in /api/course/<kit>/…; HSC ICT has its own addresses (/api/ict/…). */
export async function kitOfRoute(params: Promise<{ kit: string }>): Promise<KitContent | null> {
  const { kit } = await params;
  return isKitId(kit) && kit !== "ict" ? kitContent(kit) : null;
}
