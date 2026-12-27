import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { bankList, bankQuestion } from "@/lib/writing/bank";

const Query = z.object({ id: z.uuid().optional(), q: z.string().max(100).optional(), subject: z.uuid().optional(), offset: z.coerce.number().int().min(0).max(5000).default(0), lang: z.enum(["bn", "en"]).default("bn") });

/** Written questions of the bank to practise on, or one of them (?id=) without its marking key. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const p = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!p.success) return json({ error: "invalid" }, 400);
  if (p.data.id) {
    const b = await bankQuestion(p.data.id);
    return b ? json(b.q) : json({ error: "gone" }, 404);
  }
  return json(await bankList(user.id, { q: p.data.q, subjectId: p.data.subject, offset: p.data.offset, lang: p.data.lang }));
}
