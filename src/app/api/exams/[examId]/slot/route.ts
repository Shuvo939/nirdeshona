import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { bookSlot, cancelBooking } from "@/lib/exam/slots";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({ slotId: z.uuid() });

/** Book or move to a time slot of a live exam. */
export async function POST(req: Request, ctx: RouteContext<"/api/exams/[examId]/slot">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login_required" }, 401);
  const { examId } = await ctx.params;
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success || !z.uuid().safeParse(examId).success) return json({ error: "invalid" }, 400);
  if (await rateLimited("normal", `slot:${user.id}`)) return tooMany();
  const r = await bookSlot(examId, body.data.slotId, user.id);
  return "ok" in r ? json({ ok: true }) : json({ error: r.error }, r.error === "not_found" ? 404 : 409);
}

/** Give the booked seat back (before the slot starts). */
export async function DELETE(req: Request, ctx: RouteContext<"/api/exams/[examId]/slot">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login_required" }, 401);
  const { examId } = await ctx.params;
  if (!z.uuid().safeParse(examId).success) return json({ error: "invalid" }, 400);
  if (await rateLimited("normal", `slot:${user.id}`)) return tooMany();
  const r = await cancelBooking(examId, user.id);
  return "ok" in r ? json({ ok: true }) : json({ error: r.error }, 409);
}
