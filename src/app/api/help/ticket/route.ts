import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { ContactInput, hashIp, submitContact } from "@/lib/contact";
import { ipOf, rateLimited } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({
  name: z.string().trim().max(80).optional(),
  email: z.string().trim().max(160).optional(),
  message: z.string().trim().min(10).max(2000),
  transcript: z
    .array(z.object({ role: z.enum(["user", "agent"]), text: z.string().max(1200) }))
    .max(16)
    .default([]),
});

/** The agent's hand-off: the question and the conversation so far go to the admin inbox as a support message. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (await rateLimited("strict", `helpticket:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const b = parsed.data;
  const convo = b.transcript.length
    ? `\n\n— Conversation with Sathi —\n${b.transcript.map((t) => `${t.role === "user" ? "Member" : "Sathi"}: ${t.text.replace(/\s+/g, " ").slice(0, 400)}`).join("\n")}`
    : "";
  const input = ContactInput.safeParse({
    topic: "support",
    name: user?.name ?? b.name,
    email: user?.email ?? b.email,
    message: `${b.message}${convo}`.slice(0, 4000),
    pageUrl: "/help/ask",
  });
  if (!input.success) return json({ error: "invalid", fields: input.error.issues.map((i) => i.path[0]) }, 400);
  const r = await submitContact(input.data, { userId: user?.id ?? null, ipHash: await hashIp(ipOf(req)) });
  return r === "rate_limited" ? json({ error: "rate_limited" }, 429) : json({ ok: true });
}
