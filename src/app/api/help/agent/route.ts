import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited } from "@/lib/edge";
import { agentReply } from "@/lib/help/agent";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Body = z.object({
  message: z.string().trim().min(1).max(600),
  locale: z.enum(["bn", "en"]),
  history: z
    .array(z.object({ role: z.enum(["user", "agent"]), text: z.string().max(2000) }))
    .max(12)
    .default([]),
});

/*
 * Sathi, the help centre's support agent (lib/help/agent.ts). The session decides whose account
 * data it may read; the conversation itself is not stored (only the anonymised question, in
 * help_searches, so editors see what people ask).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (await rateLimited("normal", `helpagent:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const reply = await agentReply({
      message: parsed.data.message,
      history: parsed.data.history,
      uiLocale: parsed.data.locale,
      viewer: user ? { id: user.id, name: user.name } : null,
    });
    return json(reply);
  } catch (err) {
    return errorResponse(err);
  }
}
