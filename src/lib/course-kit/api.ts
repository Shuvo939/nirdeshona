import { json } from "@/lib/http";

import { kitAsk, kitCourse, type Ask, type KitCourse, type Verdict } from "./access";
import { kitContent } from "./all";
import type { KitContent } from "./content";
import { API_DOORS, type ApiDoor } from "./doors";
import { isKitId } from "./kit";

/** The course named in /api/course/<kit>/…; HSC ICT has its own addresses (/api/ict/…). */
export async function kitOfRoute(params: Promise<{ kit: string }>): Promise<KitContent | null> {
  const { kit } = await params;
  return isKitId(kit) && kit !== "ict" ? kitContent(kit) : null;
}

/** The answer when a lesson or tool isn't open: Pro (402), or its facts couldn't be read (503, try again). Null = open. */
export const closedBy = (v: Verdict) => (v === "open" ? null : v === "pro" ? json({ error: "pro" }, 402) : json({ error: "unavailable" }, 503));

export type Gate = {
  /** May this learner (null = signed out) have it? Null = yes; otherwise the answer to send back. */
  ask(k: KitContent, userId: string | null | undefined, what: Ask): Promise<Response | null>;
  /** The course's facts, for an answer that leaves the Pro parts out itself (the same for everyone). Null = send 503. */
  facts(k: KitContent): Promise<KitCourse | null>;
  /** This request asks for nothing that can be Pro. Say why. */
  none(why: string): void;
};

/**
 * Every API of a course is made with this, by its name in doors.ts. One declared "gate" cannot send anything good without having
 * asked: a forgotten question is an error here, not an open door.
 */
export function courseApi<C>(door: ApiDoor, handle: (req: Request, ctx: C, gate: Gate) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    let asked = false;
    const gate: Gate = {
      async ask(k, userId, what) {
        asked = true;
        return closedBy((await kitAsk(k, userId, what)).verdict);
      },
      async facts(k) {
        asked = true;
        return kitCourse(k).catch(() => null);
      },
      none() {
        asked = true;
      },
    };
    const res = await handle(req, ctx, gate);
    if (API_DOORS[door] === "gate" && !asked && res.ok) {
      console.error(`[course api] ${door} answered without asking the gate`);
      return json({ error: "server" }, 500);
    }
    return res;
  };
}
