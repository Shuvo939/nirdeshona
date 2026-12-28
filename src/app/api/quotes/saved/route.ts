import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { savedQuotes } from "@/lib/quotes/queries";

const PAGE = 12;

/** The reader's saved quotes, newest save first, a page at a time. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login_required" }, 401);
  const p = new URL(req.url).searchParams;
  const offset = Number(p.get("offset") ?? 0);
  if (!Number.isInteger(offset) || offset < 0 || offset > 5000) return json({ error: "invalid" }, 400);
  const rows = await savedQuotes(user.id, PAGE + 1, offset, p.get("locale") === "en" ? "en" : "bn");
  const res = json({ items: rows.slice(0, PAGE), more: rows.length > PAGE });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
