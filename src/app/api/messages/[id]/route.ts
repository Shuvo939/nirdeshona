import { NextResponse } from "next/server";
import { z } from "zod";

import { getSessionUserId } from "@/lib/auth/session";
import { threadMessages } from "@/lib/messages";

/** New messages after `?after=<iso>` (the open thread polls this) or older ones before `?before=<iso>`. */
export async function GET(req: Request, ctx: RouteContext<"/api/messages/[id]">) {
  const { id } = await ctx.params;
  const me = await getSessionUserId();
  if (!me) return NextResponse.json({ error: "login" }, { status: 401 });
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const url = new URL(req.url);
  const parse = (v: string | null) => {
    if (!v) return undefined;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? undefined : d;
  };
  const rows = await threadMessages(me, id, { after: parse(url.searchParams.get("after")), before: parse(url.searchParams.get("before")) });
  if (!rows) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ messages: rows }, { headers: { "Cache-Control": "no-store" } });
}
