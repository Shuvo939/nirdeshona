import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { register } from "@/lib/exam/competition";
import { json, sameOrigin } from "@/lib/http";

/** Register for a competition, or correct the details before starting. */
export async function POST(req: Request, ctx: RouteContext<"/api/exams/[examId]/register">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login_required" }, 401);
  const { examId } = await ctx.params;
  if (!z.uuid().safeParse(examId).success) return json({ error: "invalid" }, 400);
  if (await rateLimited("normal", `register:${user.id}`)) return tooMany();
  const r = await register(examId, user.id, await req.json().catch(() => null));
  if ("ok" in r) return json({ ok: true });
  return json({ error: r.error }, r.error === "not_found" ? 404 : r.error === "invalid" ? 400 : 409);
}
