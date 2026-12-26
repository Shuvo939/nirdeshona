import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited } from "@/lib/edge";
import { dishaReply } from "@/lib/help/disha";
import { errorResponse, json, sameOrigin } from "@/lib/http";
import { CODE_MAX, MODES, PHOTO_MAX, QUESTION_MAX } from "@/lib/ict/tutor-rules";

const Body = z.object({
  message: z.string().trim().max(QUESTION_MAX).default(""),
  locale: z.enum(["bn", "en"]),
  history: z
    .array(z.object({ role: z.enum(["user", "agent"]), text: z.string().max(6000) }))
    .max(12)
    .default([]),
  /** The page the reader is on, so "this lesson" means something. */
  path: z.string().max(400).optional(),
  mode: z.enum(MODES).optional(),
  lesson: z.string().regex(/^ch[1-6]\/[a-z0-9-]{2,60}$/).optional(),
  code: z.string().max(CODE_MAX).optional(),
  codeLang: z.enum(["c", "python", "web", "sql"]).optional(),
  output: z.string().max(4000).optional(),
  // A JPEG made by the browser (lib/browser/photo); read once by the AI, never stored.
  photo: z.string().max(PHOTO_MAX).regex(/^\/9j\/[A-Za-z0-9+/]+=*$/).optional(),
});

/*
 * Disha, the site's assistant (lib/help/disha.ts). The session decides whose account data it may
 * read; the conversation itself is not stored (only the anonymised question, in help_searches, so
 * editors see what people ask).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (await rateLimited("normal", `helpagent:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || (!p.data.message && !p.data.code && !p.data.photo)) return json({ error: "invalid" }, 400);
  const { locale, photo, ...rest } = p.data;
  try {
    return json(await dishaReply({ ...rest, uiLocale: locale, viewer: user ? { id: user.id, name: user.name } : null, photo: photo ? Uint8Array.from(atob(photo), (c) => c.charCodeAt(0)).buffer : undefined }));
  } catch (err) {
    return errorResponse(err);
  }
}
