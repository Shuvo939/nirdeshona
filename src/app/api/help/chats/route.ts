import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { CHAT_BYTES, ChatInput, chatsPart, keepChat, labelChat, listChats, readChat, trashAllChats, trashChat } from "@/lib/help/chats";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Id = z.uuid();

/** The reader's own conversations with Disha: the list (`?q=` looks inside them too), one with its messages (`?id=`), or a part of them all to download (`?part=`). */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `disha-chats:${user.id}`)) return json({ error: "slow_down" }, 429);
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const part = url.searchParams.get("part");
  try {
    if (part !== null) return /^\d{1,2}$/.test(part) ? json(await chatsPart(user.id, Number(part))) : json({ error: "invalid" }, 400);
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

const Label = z.object({ id: Id, title: z.string().trim().min(1).max(80).optional(), pinned: z.boolean().optional() }).refine((v) => v.title !== undefined || v.pinned !== undefined);
/** A name of their own, or pinned to the top. */
export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `disha-keep:${user.id}`)) return json({ error: "slow_down" }, 429);
  const p = Label.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    return (await labelChat(user.id, p.data.id, p.data)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
  } catch (err) {
    return errorResponse(err);
  }
}

/** One, or `?all=1` every one of them, to the Trash, 30 days. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const url = new URL(req.url);
  const all = url.searchParams.get("all") === "1";
  const id = Id.safeParse(url.searchParams.get("id"));
  if (!all && !id.success) return json({ error: "invalid" }, 400);
  try {
    if (all) return json({ ok: true, n: await trashAllChats(user.id) });
    return json({ ok: await trashChat(user.id, id.data!) });
  } catch (err) {
    return errorResponse(err);
  }
}
