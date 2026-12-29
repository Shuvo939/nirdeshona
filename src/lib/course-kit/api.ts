import { json } from "@/lib/http";

import type { Verdict } from "./access";
import { kitContent } from "./all";
import type { KitContent } from "./content";
import { isKitId } from "./kit";

/** The course named in /api/course/<kit>/…; HSC ICT has its own addresses (/api/ict/…). */
export async function kitOfRoute(params: Promise<{ kit: string }>): Promise<KitContent | null> {
  const { kit } = await params;
  return isKitId(kit) && kit !== "ict" ? kitContent(kit) : null;
}

/** The answer when a lesson or tool isn't open: Pro (402), or its facts couldn't be read (503, try again). Null = open. */
export const closedBy = (v: Verdict) => (v === "open" ? null : v === "pro" ? json({ error: "pro" }, 402) : json({ error: "unavailable" }, 503));
