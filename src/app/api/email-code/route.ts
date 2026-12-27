import { z } from "zod";

import { codeWait, confirmEmailCode, issueEmailCode } from "@/lib/auth/email-code";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const body = z.discriminatedUnion("do", [
  z.object({ do: z.literal("state"), email }),
  z.object({ do: z.literal("send"), email }),
  z.object({ do: z.literal("confirm"), email, code: z.string().regex(/^\d{6}$/), password: z.string().min(8).max(128) }),
]);

/** The code step of a sign-up (lib/auth/email-code): how long until a new code, send one, check one. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const d = p.data;
  if ((await rateLimited("bulk", `auth:${ipOf(req)}`)) || (await rateLimited("strict", `auth:e:${d.email}`))) return tooMany();
  if (d.do === "state") return json({ wait: await codeWait(d.email) });
  if (d.do === "send") return json(await issueEmailCode(d.email));
  return json(await confirmEmailCode({ email: d.email, code: d.code, password: d.password, headers: req.headers }));
}
