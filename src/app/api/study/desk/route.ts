import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { deskData } from "@/lib/study/desk";
import { DESK_TOOLS } from "@/lib/study/tools";

const Query = z.object({ tool: z.enum(DESK_TOOLS), lang: z.enum(["bn", "en"]).default("bn"), run: z.uuid().optional(), d: z.string().max(10).optional() });

/** A study tool as Disha opens it: what its own page would start with, for this reader. */
export async function GET(req: Request) {
  const p = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!p.success) return json({ error: "invalid" }, 400);
  const { tool, lang, run, d } = p.data;
  const user = await getSessionUser();
  return json(await deskData(tool, lang, user?.id ?? null, { run, d }));
}
