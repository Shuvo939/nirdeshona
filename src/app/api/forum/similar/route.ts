import { similarQuestions } from "@/lib/forum";
import { json } from "@/lib/http";

/** Questions like the title being typed ("has someone asked this already?"). */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 200);
  if (q.trim().length < 6) return json({ items: [] });
  const items = await similarQuestions(q, 5).catch(() => []);
  const res = json({ items });
  res.headers.set("cache-control", "public, max-age=60");
  return res;
}
