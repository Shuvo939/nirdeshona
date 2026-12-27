import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { creditsFor } from "@/lib/credits";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { readPage } from "@/lib/photo";

/** About 2 MB of JPEG: a page at 1800 px is a third of that. */
const Body = z.object({ photo: z.string().max(2_800_000).regex(/^\/9j\/[A-Za-z0-9+/]+=*$/), hand: z.boolean().default(false) });

/** What an AI reading costs and what is left (asked for only when the button is about to be shown). */
export async function GET() {
  const user = await getSessionUser().catch(() => null);
  if (!user) return json({ signedIn: false });
  const c = await creditsFor(user.id);
  return json({ signedIn: true, left: c.left, renewsAt: c.renewsAt, cost: c.prices.scan });
}

/** One photographed page read by AI (lib/photo). Signed-in only; the photo is not stored. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `scan:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false, error: "photo" }, 400);
  try {
    const r = await readPage(user.id, Uint8Array.from(atob(p.data.photo), (c) => c.charCodeAt(0)).buffer, p.data.hand);
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : r.error === "empty" ? 422 : 503);
  } catch (err) {
    console.error("[scan]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
