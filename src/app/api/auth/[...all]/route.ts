import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/lib/auth/server";
import { ipOf, rateLimited } from "@/lib/edge";

export async function GET(req: Request) {
  return toNextJsHandler(getAuth()).GET(req);
}

// Password, code and reset endpoints: 20 tries a minute per IP (Cloudflare rate limit, before any database work).
const GUARDED = /\/(sign-in|sign-up|email-otp|forget-password|request-password-reset|reset-password|send-verification-email|change-password|change-email)/;

export async function POST(req: Request) {
  const path = new URL(req.url).pathname;
  if (GUARDED.test(path) && (await rateLimited("strict", `auth:${ipOf(req)}`))) {
    return Response.json(
      { code: "TOO_MANY_REQUESTS", message: "অনেকবার চেষ্টা হয়েছে — এক মিনিট পর আবার চেষ্টা করুন। Too many attempts — try again in a minute." },
      { status: 429, headers: { "retry-after": "60" } },
    );
  }
  return toNextJsHandler(getAuth()).POST(req);
}
