import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { CHAT_BYTES, ChatInput, keepChat, listChats, readChat, trashChat } from "@/lib/help/chats";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Id = z.uuid();

/** The reader's own conversations with Disha: the list (`?q=` looks inside them too), or one with its messages (`?id=`). */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `disha-chats:${user.id}`)) return json({ error: "slow_down" }, 429);
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  try {
    if (id === null) return json({ chats: await listChats(user.id, (url.searchParams.get("q") ?? "").slice(0, 80)) });
    const chat = Id.safeParse(id).success ? await readChat(user.id, id) : null;
    return chat ? json({ chat }) : json({ error: "not_found" }, 404);
  } catch (err) {
    return errorResponse(err);
  }
}

/** Keeps one after an answer. 409: another device wrote in it meanwhile (nothing is overwritten). */
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `disha-keep:${user.id}`)) return json({ error: "slow_down" }, 429);
  const body = await req.text();
  if (body.length > CHAT_BYTES) return json({ error: "too_long" }, 413);
  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    raw = null;
  }
  const p = ChatInput.safeParse(raw);
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const at = await keepChat(user.id, p.data);
    return at ? json({ at }) : json({ error: "changed" }, 409);
  } catch (err) {
    return errorResponse(err);
  }
}

/** To the Trash, 30 days. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const id = Id.safeParse(new URL(req.url).searchParams.get("id"));
  if (!id.success) return json({ error: "invalid" }, 400);
  try {
    return json({ ok: await trashChat(user.id, id.data) });
  } catch (err) {
    return errorResponse(err);
  }
}
