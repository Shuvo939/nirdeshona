import { NextResponse, type NextRequest } from "next/server";

import { ACCOUNT_HINT_COOKIE, hasSessionCookie } from "@/lib/auth/cookies";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { isScannerPath } from "@/lib/bots";
import { EXAM_PICK_COOKIE, parsePick, pickQuery } from "@/lib/exam/pick";
import { MOVED, movedTask, taskPath } from "@/lib/tools/studios";
import { BLOG_HOST, blogRoute } from "@/lib/edge/blog-host.mjs";
import { chatTarget, isPhone, pageUnder } from "@/lib/chat/links";

/*
 * Runs before every page (cached or not), so it must stay cheap: no database, no session lookup.
 *
 * - Vulnerability scanners (wp-admin, .php, .env …) get a bare 404 instead of a rendered page.
 * - Every page lives under /bn (default) or /en; other paths redirect to the last language used.
 * - The account hint cookie follows the session cookie (see lib/auth/cookies.ts).
 * - A member with a class in their setup opens /exams straight on it (lib/exam/pick.ts).
 * - A chat address opened directly on a phone opens the chat popup over a page (lib/chat/links.ts).
 * - On blog.nirdeshona.com, /bn/education is the app's /bn/blog/education (the address stays);
 *   the Worker already sent main-site pages back to nirdeshona.com (lib/edge/blog-host.mjs).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isScannerPath(pathname)) {
    return new NextResponse("Not found", { status: 404, headers: { "content-type": "text/plain", "cache-control": "public, max-age=86400" } });
  }

  const first = pathname.split("/")[1];

  const host = request.headers.get("host")?.split(":")[0] ?? request.nextUrl.hostname;
  if (host === BLOG_HOST && isLocale(first)) {
    const r = blogRoute(host, pathname, "", { siteOrigin: "" });
    if (r?.path && r.path !== pathname) {
      const to = request.nextUrl.clone();
      to.pathname = r.path;
      const response = NextResponse.rewrite(to);
      if (request.cookies.get(LOCALE_COOKIE)?.value !== first) response.cookies.set(LOCALE_COOKIE, first, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
      return response;
    }
  }

  if (isLocale(first)) {
    const signedIn = hasSessionCookie((n) => request.cookies.get(n)?.value);
    // Signed out on a page of one's own: sign in first, then open that very page. (The layouts check
    // too, but a layout does not know the address, so every link would end on the dashboard's first page.)
    if (!signedIn && /^\/(?:bn|en)\/(?:dashboard|account)(?:\/|$)/.test(pathname)) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}/login`;
      to.search = `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
      return NextResponse.redirect(to, 307);
    }
    // Chats are popups on phones, and Disha is one for guests everywhere. In-app moves (RSC) are the dock's own work.
    const chat = request.headers.get("rsc") ? null : chatTarget(pathname);
    if (chat && (chat === "disha" ? !signedIn || isPhone(request.headers) : signedIn && isPhone(request.headers))) {
      const to = new URL(pageUnder(request.headers.get("referer"), request.headers.get("host"), first), request.url);
      to.searchParams.set("chat", chat);
      return NextResponse.redirect(to, 307);
    }
    // Disha has no page of its own: old links open the assistant in the help centre.
    if (/^\/(?:bn|en)\/help\/ask\/?$/.test(pathname)) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}/help`;
      to.search = `?sathi=${encodeURIComponent((request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 600) || "1")}`;
      return NextResponse.redirect(to, 308);
    }
    // A member's home: /bn shows their own page (the URL stays); ?view=public shows the public one.
    // The edge never caches /bn for a session (ANON_EDGE in cf-worker-entry.mjs).
    if (signedIn && /^\/(?:bn|en)\/exams\/?$/.test(pathname) && !request.nextUrl.search) {
      const pick = parsePick(request.cookies.get(EXAM_PICK_COOKIE)?.value);
      if (pick) {
        const to = request.nextUrl.clone();
        to.pathname = `/${first}/exams`;
        to.search = `?${pickQuery(pick)}`;
        return NextResponse.redirect(to, 307);
      }
    }
    // Revision lives in the dashboard: the old session address goes to the new one (query kept).
    if (/^\/(?:bn|en)\/study\/review\/?$/.test(pathname)) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}/dashboard/review/session`;
      return NextResponse.redirect(to, 308);
    }
    // There are no separate articles: every post is a blog post, edited under /admin/blog.
    const old = /^\/(?:bn|en)\/admin\/articles(?:\/(new|[0-9a-f-]{36}))?\/?$/.exec(pathname);
    if (old) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}/admin/blog${!old[1] ? "" : old[1] === "new" ? "/new" : `/${old[1]}/edit`}`;
      const status = to.searchParams.get("status");
      if (status) to.searchParams.delete("status");
      if (status && status !== "review") to.searchParams.set("tab", status);
      return NextResponse.redirect(to, 308);
    }
    // The tools stand in studios: an address of before goes to the same tool's new one.
    const tool = /^\/(?:bn|en)\/tools\/([a-z-]+)\/?$/.exec(pathname)?.[1];
    if (tool && Object.hasOwn(MOVED, tool)) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}${taskPath(MOVED[tool as keyof typeof MOVED])}`;
      return NextResponse.redirect(to, 301);
    }
    // A CV, a biodata and a cover letter are made on one page.
    const task = /^\/(?:bn|en)\/tools\/([a-z-]+)\/([a-z-]+)\/?$/.exec(pathname);
    const now = task && movedTask(task[1], task[2]);
    if (now) {
      const to = request.nextUrl.clone();
      const [path, query] = now.split("?");
      to.pathname = `/${first}${path}`;
      new URLSearchParams(query).forEach((v, k) => to.searchParams.set(k, v));
      return NextResponse.redirect(to, 301);
    }
    // Disha has her own part of the admin; her answers were at /admin/sathi.
    const sathi = /^\/(?:bn|en)\/admin\/sathi(\/(?:new|[0-9a-f-]{36}))?\/?$/.exec(pathname);
    if (sathi) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}/admin/disha/knowledge${sathi[1] ?? ""}`;
      return NextResponse.redirect(to, 308);
    }
    // Saved questions live in the dashboard's Saved page now (one place, with tabs).
    if (/^\/(?:bn|en)\/exams\/saved\/?$/.test(pathname)) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}/dashboard/saved`;
      to.search = "?tab=questions";
      return NextResponse.redirect(to, 308);
    }
    if (/^\/(?:bn|en)\/docs\/learners\/tutors\/?$/.test(pathname)) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}/docs/learners/messages`;
      return NextResponse.redirect(to, 308);
    }
    // The tutor service and the Q&A section are gone: their old addresses open the community.
    if (/^\/(?:bn|en)\/(?:tutors|tuition|community\/(?:tutors|questions))(?:\/|$)/.test(pathname)) {
      const to = request.nextUrl.clone();
      to.pathname = `/${first}/community`;
      to.search = "";
      return NextResponse.redirect(to, 308);
    }
    const home = signedIn && /^\/(?:bn|en)\/?$/.test(pathname) && request.nextUrl.searchParams.get("view") !== "public";
    // A member's community and blog feeds are ranked for them on the server (…/mine; the URL stays),
    // so the first paint is already their own order. Guests keep the cached shared page.
    const feed = signedIn ? /^\/(?:bn|en)\/(community|blog)\/?$/.exec(pathname)?.[1] : undefined;
    const response = home
      ? NextResponse.rewrite(new URL(`/${first}/me`, request.url))
      : feed
        ? NextResponse.rewrite(new URL(`/${first}/${feed}/mine${request.nextUrl.search}`, request.url))
        : NextResponse.next();
    if (request.cookies.get(LOCALE_COOKIE)?.value !== first) {
      response.cookies.set(LOCALE_COOKIE, first, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
    }
    const hinted = !!request.cookies.get(ACCOUNT_HINT_COOKIE)?.value;
    if (signedIn && !hinted) response.cookies.set(ACCOUNT_HINT_COOKIE, "1", { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
    if (!signedIn && hinted) response.cookies.delete(ACCOUNT_HINT_COOKIE);
    return response;
  }

  const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(preferred) ? preferred : DEFAULT_LOCALE;
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url, 307);
}

export const config = {
  matcher: ["/((?!api|vendor/|samples/|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|woff2?|ttf|otf)$).*)"],
};
