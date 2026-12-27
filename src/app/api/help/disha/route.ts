import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited } from "@/lib/edge";
import { rateChat, rateReply } from "@/lib/help/replies";
import { myReports, ReportInput, reportReply } from "@/lib/help/reports";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Body = z.discriminatedUnion("do", [
  z.object({ do: z.literal("rate"), ref: z.uuid(), helpful: z.boolean() }),
  z.object({ do: z.literal("chat"), ref: z.uuid(), helpful: z.boolean() }),
  ReportInput.extend({ do: z.literal("report") }),
]);

/** What readers say about Disha's answers: helpful or not (one tap), a report, and how the whole chat went. Guests too. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  const who = user?.id ?? ipOf(req);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  if (await rateLimited(p.data.do === "report" ? "strict" : "normal", `disha-say:${who}`)) return json({ error: "slow_down" }, 429);
  try {
    if (p.data.do === "rate") return json({ ok: await rateReply(p.data.ref, p.data.helpful, who) });
    if (p.data.do === "chat") return json({ ok: await rateChat(p.data.ref, p.data.helpful) });
    const { do: _, ...report } = p.data;
    void _;
    const r = await reportReply(report, user ? { id: user.id, name: user.name } : null);
    return "error" in r ? json(r, r.error === "too_many" ? 429 : 400) : json(r);
  } catch (err) {
    return errorResponse(err);
  }
}

/** The reader's own reports and where they stand. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ reports: [] });
  return json({ reports: await myReports(user.id) });
}
