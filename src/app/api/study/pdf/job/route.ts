import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { pdfJob } from "@/lib/pdfchat";
import { isPageJob, JOB_CHARS, PAGE_JOBS, PASSAGE_JOBS, PASSAGE_MAX } from "@/lib/pdfchat/jobs";
import { PictureBody } from "@/lib/pdfchat/picture-body";
import { CHUNK_CHARS, NAME_MAX, PAGES_MAX } from "@/lib/pdfchat/rules";

const Body = z
  .object({
    job: z.enum([...PAGE_JOBS, ...PASSAGE_JOBS]),
    fileName: z.string().trim().max(NAME_MAX * 2).transform((s) => s.slice(0, NAME_MAX)),
    chunks: z.array(z.object({ page: z.number().int().min(1).max(PAGES_MAX * 5), text: z.string().trim().min(1).max(Math.max(PASSAGE_MAX, Math.ceil(CHUNK_CHARS * 1.3))) })).min(1).max(PAGES_MAX),
    pages: z.string().max(60).regex(/^[\d০-৯ ,–-]*$/).default(""),
    lang: z.enum(["bn", "en"]),
    picture: PictureBody,
  })
  .refine((b) => b.chunks.reduce((s, c) => s + c.text.length, 0) <= (isPageJob(b.job) ? JOB_CHARS : PASSAGE_MAX));

/** A one-tap job on the person's own PDF (lib/pdfchat/jobs), from the text their browser read. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `pdf:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const r = await pdfJob(user.id, p.data);
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : r.error === "empty" ? 422 : 503);
  } catch (err) {
    console.error("[pdf job]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
