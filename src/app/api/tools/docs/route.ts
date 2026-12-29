import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { cloudDocs, dropCloudDoc, putCloudDoc } from "@/lib/tools/cloud";

const Body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("put"), doc: z.record(z.string(), z.unknown()), /** Chosen again by hand after it was taken out. */ again: z.boolean().default(false) }),
  z.object({ op: z.literal("drop"), id: z.string().regex(/^[a-z0-9]{4,40}$/) }),
]);
/** Twenty-four sections of long text; photos are not sent. */
const TOO_BIG = 400_000;

/** The documents this member keeps in the account. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  return json({ docs: await cloudDocs(user.id) });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `tooldocs:${user.id}`)) return tooMany();
  const text = await req.text();
  if (text.length > TOO_BIG) return json({ error: "invalid" }, 413);
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    /* answered below */
  }
  const p = Body.safeParse(raw);
  if (!p.success) return json({ error: "invalid" }, 400);
  if (p.data.op === "drop") {
    await dropCloudDoc(user.id, p.data.id);
    return json({ ok: true });
  }
  const r = await putCloudDoc(user.id, p.data.doc, p.data.again);
  return r === "ok" ? json({ ok: true }) : json({ error: r }, r === "full" ? 409 : 400);
}
