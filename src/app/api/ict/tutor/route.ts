import { ictToolLocked } from "@/lib/ict/course";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { askIctTutor } from "@/lib/ict/tutor";
import { CODE_MAX, HISTORY_TURNS, MODES, PHOTO_MAX, QUESTION_MAX } from "@/lib/ict/tutor-rules";

const Body = z.object({
  mode: z.enum(MODES),
  question: z.string().trim().max(QUESTION_MAX).default(""),
  lesson: z.string().regex(/^ch[1-6]\/[a-z0-9-]{2,60}$/).optional(),
  code: z.string().max(CODE_MAX).optional(),
  lang: z.enum(["c", "python", "web", "sql"]).optional(),
  output: z.string().max(4000).optional(),
  history: z.array(z.object({ who: z.enum(["me", "ai"]), text: z.string().max(6000) })).max(HISTORY_TURNS).default([]),
  // A JPEG made by the browser (lib/browser/photo); read once by the AI, never stored.
  photo: z.string().max(PHOTO_MAX).regex(/^\/9j\/[A-Za-z0-9+/]+=*$/).optional(),
});

/** The HSC ICT tutor (lib/ict/tutor). Signed-in only, the site's AI tutor quota. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `tutor:${user.id}`)) return tooMany();
  if (await ictToolLocked(user.id, "tutor")) return json({ error: "pro" }, 402);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || (!p.data.question && !p.data.code && !p.data.photo)) return json({ error: "invalid" }, 400);
  try {
    const { photo, ...rest } = p.data;
    const r = await askIctTutor({ userId: user.id, ...rest, photo: photo ? Uint8Array.from(atob(photo), (c) => c.charCodeAt(0)).buffer : undefined });
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : 503);
  } catch (err) {
    console.error("[ict-tutor]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
