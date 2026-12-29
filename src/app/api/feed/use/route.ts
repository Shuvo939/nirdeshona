import { NextResponse } from "next/server";
import { z } from "zod";

import { personOf } from "@/lib/ai/free-use";
import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { learnsFrom } from "@/lib/feed/learn";
import { recordUses } from "@/lib/feed/priority";
import { USE_KINDS } from "@/lib/feed/priority-rules";
import { sameOrigin } from "@/lib/http";

const Body = z.object({
  uses: z.array(z.object({ item: z.string().regex(/^(s:[0-9a-f-]{36}|l:[tfb]:[a-z0-9-]{2,40})$/), kind: z.enum(USE_KINDS), n: z.number().int().min(1).max(20).optional() })).min(1).max(80),
});

/** What was shown and used, for the priorities (lib/feed/use.ts). Anybody's, and kept without saying whose. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const raw = await req.text();
  if (raw.length > 12_000) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const b = Body.safeParse(body);
  if (!b.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (await rateLimited("bulk", `use:${ipOf(req)}`)) return tooMany();
  const user = await getSessionUser().catch(() => null);
  if (user && !(await learnsFrom(user.id))) return new NextResponse(null, { status: 204 });
  await recordUses(await personOf(user?.id ?? null, req), b.data.uses).catch((e) => console.error("[feed use]", e));
  return new NextResponse(null, { status: 204 });
}
