import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/lib/auth/server";
import { ipOf, rateLimited } from "@/lib/edge";

export async function GET(req: Request) {
  return toNextJsHandler(getAuth()).GET(req);
}

// Password, code and reset endpoints (Cloudflare rate limits, before any database work):
//  - 20 tries a minute per e-mail (from any address): guessing one account's password or flooding one
//    inbox; requests without an e-mail (reset by token, change password) count per address instead;
//  - 300 a minute per address overall: a flood across many accounts, while a whole school lab or a
//    mobile carrier's shared IP can still sign in together at the start of a live exam.
const GUARDED = /\/(sign-in|sign-up|email-otp|forget-password|request-password-reset|reset-password|send-verification-email|change-password|change-email)/;

async function emailOf(req: Request): Promise<string> {
  try {
    const body = (await req.clone().json()) as { email?: unknown };
    return typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
  } catch {
    return "";
  }
}

async function strictKey(req: Request, ip: string) {
  const email = await emailOf(req);
  return email ? `auth:e:${email}` : `auth:ip:${ip}`;
}

export async function POST(req: Request) {
  const path = new URL(req.url).pathname;
  const ip = ipOf(req);
  if (GUARDED.test(path) && ((await rateLimited("bulk", `auth:${ip}`)) || (await rateLimited("strict", await strictKey(req, ip))))) {
    return Response.json(
      { code: "TOO_MANY_REQUESTS", message: "অনেকবার চেষ্টা হয়েছে — এক মিনিট পর আবার চেষ্টা করুন। Too many attempts — try again in a minute." },
      { status: 429, headers: { "retry-after": "60" } },
    );
  }
  return toNextJsHandler(getAuth()).POST(req);
}
