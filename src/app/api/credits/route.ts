import { getSessionUser } from "@/lib/auth/session";
import { creditBalance, creditHistory } from "@/lib/credits";
import { json } from "@/lib/http";

/** The signed-in person's balance (account menu), or with `?page=` a page of their history. Never what a credit costs us. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const q = new URL(req.url).searchParams;
  const page = Number(q.get("page"));
  if (!q.has("page")) return json({ left: (await creditBalance(user.id)).total });
  if (!Number.isInteger(page) || page < 1 || page > 5000) return json({ error: "invalid" }, 400);
  const only = q.get("only");
  return json(await creditHistory(user.id, { page, only: only === "use" || only === "add" ? only : undefined }));
}
