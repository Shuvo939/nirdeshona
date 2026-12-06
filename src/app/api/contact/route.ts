import { getSessionUser } from "@/lib/auth/session";
import { verifyCaptcha } from "@/lib/captcha";
import { ContactInput, hashIp, submitContact } from "@/lib/contact";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  if (await rateLimited("strict", `contact:${ipOf(req)}`)) return tooMany();
  const body = await req.json().catch(() => null);
  const parsed = ContactInput.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? "_")] ??= i.message;
    // A filled honeypot gets a quiet "ok" so bots learn nothing.
    if (fieldErrors.website) return json({ ok: true });
    return json({ error: "invalid", fieldErrors }, 400);
  }
  if (!(await verifyCaptcha(req.headers.get("x-captcha-token"), req.headers.get("x-captcha-answer")))) return json({ error: "captcha" }, 400);

  const user = await getSessionUser();
  const ipHash = await hashIp(req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null);
  const result = await submitContact(parsed.data, { userId: user?.id ?? null, ipHash });
  if (result === "rate_limited") return json({ error: "rate_limited" }, 429);
  return json({ ok: true });
}
