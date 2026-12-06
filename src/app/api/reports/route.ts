import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { fileReport, ReportInput } from "@/lib/reports";

/** A signed-in reader reports a post, comment, lesson, exam question … (the report popup). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("strict", `report:${user.id}`)) return tooMany();
  const body = ReportInput.safeParse(await req.json().catch(() => null));
  if (!body.success) return json({ error: "invalid" }, 400);
  const res = await fileReport(user.id, body.data);
  if (res === "not_found") return json({ error: "not_found" }, 404);
  if (res === "rate_limited") return json({ error: "rate_limited" }, 429);
  return json({ ok: true });
}
