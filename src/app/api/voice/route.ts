import { hear } from "@/lib/ai";
import { takeFree } from "@/lib/ai/free-use";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { mayBeHeard } from "@/lib/voice/allowed";
import { MAX_BYTES, wavSeconds } from "@/lib/voice/wav";

/**
 * Speech to text where the browser can't do it itself: a WAV of at most 30 seconds (lib/voice/record) goes to
 * Whisper on Cloudflare and its words come back. The recording is never stored and never logged, nor are the words.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login_required" }, 401);
  if (!(await mayBeHeard(user.role))) return json({ error: "off" }, 403);
  if (await rateLimited("strict", `voice:${user.id}`)) return tooMany();
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return json({ error: "too_large" }, 413);
  const file = await req.arrayBuffer().catch(() => null);
  const seconds = file && wavSeconds(file);
  if (!file || !seconds) return json({ error: "invalid" }, 400);
  if (!(await takeFree({ userId: user.id }, "voice"))) return json({ error: "used_up" }, 429);
  const text = await hear(file, seconds, new URL(req.url).searchParams.get("lang") === "en" ? "en" : "bn", { userId: user.id });
  const res = text === null ? json({ error: "failed" }, 503) : json({ text });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
