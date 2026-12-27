import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { askPdf } from "@/lib/pdfchat";
import { PictureBody } from "@/lib/pdfchat/picture-body";
import { CHUNK_CHARS, CHUNKS_SENT, HISTORY_TURNS, NAME_MAX, PAGES_MAX, QUESTION_MAX, TURN_MAX } from "@/lib/pdfchat/rules";

const Body = z.object({
  question: z.string().trim().min(2).max(QUESTION_MAX),
  fileName: z.string().trim().max(NAME_MAX * 2).transform((s) => s.slice(0, NAME_MAX)),
  chunks: z.array(z.object({ page: z.number().int().min(1).max(PAGES_MAX * 5), text: z.string().max(Math.ceil(CHUNK_CHARS * 1.3)) })).min(1).max(CHUNKS_SENT),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(TURN_MAX * 5).transform((s) => s.slice(0, TURN_MAX)) })).max(HISTORY_TURNS * 3).default([]),
  lang: z.enum(["bn", "en"]),
  picture: PictureBody,
});

/** A question about the person's own PDF, with the excerpts their browser picked (lib/pdfchat). Nothing is stored. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `pdf:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const r = await askPdf(user.id, { ...p.data, history: p.data.history.slice(-HISTORY_TURNS) });
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : 503);
  } catch (err) {
    console.error("[pdf]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
