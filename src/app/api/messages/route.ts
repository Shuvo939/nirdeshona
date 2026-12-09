import { NextResponse } from "next/server";

import { getSessionUserId } from "@/lib/auth/session";
import { listConversations } from "@/lib/messages";

/** The signed-in member's conversations, for the chat popup (components/messages/chat-dock.tsx). */
export async function GET() {
  const me = await getSessionUserId();
  if (!me) return NextResponse.json({ error: "login" }, { status: 401 });
  const list = await listConversations(me);
  return NextResponse.json({ items: list.map((c) => ({ ...c, lastAt: c.lastAt.toISOString() })) }, { headers: { "Cache-Control": "no-store" } });
}
