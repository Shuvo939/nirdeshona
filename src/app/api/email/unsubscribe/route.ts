import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { applyUnsubscribe } from "@/lib/notifications";
import { checkUnsubToken, isUnsubScope } from "@/lib/notifications/token";

/*
 * Unsubscribe links (lib/notifications). The token (HMAC of user id + scope) is the authorisation,
 * so this works signed out and from mail clients.
 *   GET  → the confirm page (link scanners open links; they must not unsubscribe anyone).
 *   POST → unsubscribe: RFC 8058 one-click from the mail client, or the confirm page's form.
 */

const secret = () => env("AUTH_SECRET") ?? "dev-only-secret";

export function GET(req: Request) {
  const url = new URL(req.url);
  const to = new URL("/bn/unsubscribe", url);
  for (const k of ["u", "s", "t"]) to.searchParams.set(k, url.searchParams.get(k) ?? "");
  return NextResponse.redirect(to, 303);
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const form = await req.formData().catch(() => null);
  const get = (k: string) => String(form?.get(k) ?? url.searchParams.get(k) ?? "");
  const u = get("u");
  const s = get("s");
  const t = get("t");
  const oneClick = form?.get("List-Unsubscribe") === "One-Click";
  const ok = !!u && isUnsubScope(s) && (await checkUnsubToken(u, s, t, secret()));
  if (ok) await applyUnsubscribe(u, s as Parameters<typeof applyUnsubscribe>[1]);
  if (oneClick) return new NextResponse(ok ? "unsubscribed" : "invalid link", { status: ok ? 200 : 400 });
  const lang = get("lang") === "en" ? "en" : "bn";
  const back = new URL(`/${lang}/unsubscribe`, url);
  back.searchParams.set(ok ? "done" : "bad", s);
  return NextResponse.redirect(back, 303);
}
