import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/cookies";
import { env } from "@/lib/env";
import { getSiteState } from "@/lib/site";
import { makePass, PASS_DAYS } from "@/lib/site/pass";
import { mayEnter, SITE_PASS_COOKIE } from "@/lib/site/state";

/**
 * The closed page's "Invited? Sign in" link. Signs the visitor in first if needed (the Worker lets
 * the sign-in pages through), then gives an allowed account the pass cookie and goes back.
 * Accounts that aren't on the list go back to the closed page with ?site=denied.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = safeNextPath(url.searchParams.get("next"), "/");
  const lang = next.startsWith("/en") ? "en" : "bn";
  const here = `/api/site/pass?next=${encodeURIComponent(next)}`;
  const user = await getSessionUser();
  if (!user) return NextResponse.redirect(new URL(`/${lang}/login?next=${encodeURIComponent(here)}`, url));
  if (user.needsCode) return NextResponse.redirect(new URL(`/${lang}/verify-login?next=${encodeURIComponent(here)}`, url));
  const { state } = await getSiteState().catch(() => ({ state: null }));
  const secret = env("AUTH_SECRET");
  if (!secret || !mayEnter(state, user)) {
    const back = new URL(next, url);
    back.searchParams.set("site", "denied");
    return NextResponse.redirect(back);
  }
  const res = NextResponse.redirect(new URL(next, url));
  res.cookies.set(SITE_PASS_COOKIE, await makePass(secret, user), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: PASS_DAYS * 86_400 });
  return res;
}
