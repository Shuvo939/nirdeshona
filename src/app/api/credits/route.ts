import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { chooseCredits, creditBalance, creditChoice, creditHistory } from "@/lib/credits";
import { rateLimited } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

/** The signed-in person's balance (account menu), with `?choice` their own rules, or with `?page=` a page of their history. Never what a credit costs us. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const q = new URL(req.url).searchParams;
  const page = Number(q.get("page"));
  // Disha's settings inside the chat.
  if (q.has("choice")) return json((await creditChoice(user.id)) ?? { upTo: 0, times: 0, today: false, perDay: null, perMonth: null });
  if (!q.has("page")) return json({ left: (await creditBalance(user.id)).total });
  if (!Number.isInteger(page) || page < 1 || page > 5000) return json({ error: "invalid" }, 400);
  const only = q.get("only");
  return json(await creditHistory(user.id, { page, only: only === "use" || only === "add" ? only : undefined }));
}

const Choice = z.object({ upTo: z.number().int().min(0).max(100), perDay: z.number().int().min(1).max(100_000).nullable(), perMonth: z.number().int().min(1).max(1_000_000).nullable() }).partial();
/** Their own rules: up to how much without asking, and the most in a day or month. */
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `credits:${user.id}`)) return json({ error: "slow_down" }, 429);
  const p = Choice.safeParse(await req.json().catch(() => null));
  if (!p.success || !Object.keys(p.data).length) return json({ error: "invalid" }, 400);
  // What stands now, read back: the page shows this, not what it hoped for.
  return json(await chooseCredits(user.id, p.data));
}
