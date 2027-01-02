import { z } from "zod";

import { changeOwn, connect, disconnect, ownSettings, ownState } from "@/lib/ai/own";
import { OWN_IDS, OWN_TOOLS } from "@/lib/ai/own-rules";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { errorResponse, json, sameOrigin } from "@/lib/http";

/*
 * The signed-in person's own AI accounts. A key comes in once, when it is connected, and never goes out
 * again: an answer carries its last four characters at most. Nobody is named here but the session's person.
 */
const Provider = z.enum(OWN_IDS as [(typeof OWN_IDS)[number], ...typeof OWN_IDS]);
const Model = z.string().max(120).nullable();

export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  return ownState(user.id).then((s) => json(s), errorResponse);
}

async function guard(req: Request, kind: "strict" | "normal") {
  if (!sameOrigin(req)) return { res: json({ error: "forbidden" }, 403) };
  const user = await getSessionUser();
  if (!user) return { res: json({ error: "login" }, 401) };
  if (await rateLimited(kind, `own-ai:${user.id}`)) return { res: json({ error: "slow_down" }, 429) };
  return { user, body: await req.json().catch(() => null) };
}

const Connect = z.object({ provider: Provider, key: z.string().min(8).max(400), consent: z.literal(true), auto: z.boolean() });
export async function POST(req: Request) {
  const g = await guard(req, "strict");
  if (g.res) return g.res;
  const p = Connect.safeParse(g.body);
  if (!p.success) return json({ error: "shape" }, 400);
  try {
    const r = await connect(g.user.id, p.data.provider, p.data.key, { auto: p.data.auto });
    return r.ok ? json({ warn: r.warn, state: await ownState(g.user.id) }) : json({ error: r.error }, r.error === "off" ? 403 : 400);
  } catch (err) {
    return errorResponse(err);
  }
}

const Change = z.union([
  z.object({ provider: Provider, model: Model.optional(), paused: z.boolean().optional(), primary: z.literal(true).optional() }).strict(),
  z.object({ auto: z.boolean().optional(), first: z.boolean().optional(), off: z.array(z.enum(OWN_TOOLS)).max(OWN_TOOLS.length).optional() }).strict(),
]);
export async function PATCH(req: Request) {
  const g = await guard(req, "normal");
  if (g.res) return g.res;
  const p = Change.safeParse(g.body);
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    if ("provider" in p.data) {
      const { provider, ...v } = p.data;
      const r = await changeOwn(g.user.id, provider, v);
      if (r !== "ok") return json({ error: r }, r === "gone" ? 404 : 400);
    } else await ownSettings(g.user.id, p.data);
    return json({ state: await ownState(g.user.id) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: Request) {
  const g = await guard(req, "normal");
  if (g.res) return g.res;
  const p = z.object({ provider: Provider }).safeParse(g.body);
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    await disconnect(g.user.id, p.data.provider);
    return json({ state: await ownState(g.user.id) });
  } catch (err) {
    return errorResponse(err);
  }
}
