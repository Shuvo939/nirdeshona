import { getSessionUser } from "@/lib/auth/session";
import { listNotifications } from "@/lib/community/notify";
import { json } from "@/lib/http";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const rows = await listNotifications(user.id, 20).catch(() => []);
  const res = json({ items: rows.map((n) => ({ id: n.id, kind: n.kind, title: n.title, body: n.body, href: n.href, read: !!n.readAt, createdAt: n.createdAt.toISOString() })) });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
