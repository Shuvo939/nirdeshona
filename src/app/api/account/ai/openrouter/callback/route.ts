import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { finishRouter, OAUTH_COOKIE } from "@/lib/ai/own";
import { getSessionUser } from "@/lib/auth/session";

/** Back from OpenRouter. Where it goes next is fixed here; nothing of the address is followed. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const user = await getSessionUser();
  const end = user
    ? await finishRouter(user.id, (await cookies()).get(OAUTH_COOKIE)?.value, url.searchParams).catch((err) => {
        console.error("[own ai] callback", err instanceof Error ? err.name : "failed");
        return { lang: "bn" as const, tab: false, result: "down" as const };
      })
    : { lang: "bn" as const, tab: false, result: "mismatch" as const };
  const res = NextResponse.redirect(new URL(`/${end.lang}/account?tab=ai&ai=${end.result}${end.tab ? "&back=1" : ""}`, url));
  res.cookies.set(OAUTH_COOKIE, "", { httpOnly: true, maxAge: 0, path: "/api/account/ai/openrouter" });
  res.headers.set("referrer-policy", "no-referrer");
  res.headers.set("cache-control", "no-store");
  return res;
}
