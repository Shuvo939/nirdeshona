import { NextResponse } from "next/server";
import { z } from "zod";

import { getSessionUserId } from "@/lib/auth/session";
import { getDict } from "@/lib/i18n/dict";
import { getThread, threadMessages } from "@/lib/messages";
import { profileHref } from "@/lib/profile/link";

/**
 * `?full=1&lang=bn`: the whole conversation for the chat popup (marks it read, like opening the page).
 * Otherwise: older messages before `?before=<iso>`, or new ones after `?after=<iso>` (only when the live socket is down). */
export async function GET(req: Request, ctx: RouteContext<"/api/messages/[id]">) {
  const { id } = await ctx.params;
  const me = await getSessionUserId();
  if (!me) return NextResponse.json({ error: "login" }, { status: 401 });
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const url = new URL(req.url);
  if (url.searchParams.get("full")) {
    const lang = url.searchParams.get("lang") === "en" ? "en" : "bn";
    const th = await getThread(me, id);
    if (!th) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const L = getDict(lang).messages;
    const problem = th.iBlocked ? L.blocked : th.problem && th.problem !== "wait" ? L.errors[th.problem] : null;
    return NextResponse.json(
      {
        id: th.id,
        other: { id: th.other.id, name: th.other.name, image: th.other.image, verifiedTutor: th.other.verifiedTutor, staff: th.other.staff },
        profileHref: profileHref(lang, th.other),
        initial: th.messages,
        hasMore: th.hasMore,
        problem,
        iBlocked: th.iBlocked,
        minor: th.minor,
        otherReadAt: th.otherReadAt,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const parse = (v: string | null) => {
    if (!v) return undefined;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? undefined : d;
  };
  const r = await threadMessages(me, id, { after: parse(url.searchParams.get("after")), before: parse(url.searchParams.get("before")) });
  if (!r) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(r, { headers: { "Cache-Control": "no-store" } });
}
