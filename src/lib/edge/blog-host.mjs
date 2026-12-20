/*
 * blog.nirdeshona.com (pure; used by cf-worker-entry.mjs, copied next to it at build; tested).
 *
 * The blog's pages live in the app at /<lang>/blog/...; on the blog's own address they are
 * served without "/blog":  blog.nirdeshona.com/bn/education  →  internally /bn/blog/education.
 *   - On the blog host: files, /_next and /api pass through; /<lang>/<a main-site page>
 *     (exams, login, dashboard…) goes to the main site; everything else is a blog address.
 *   - On the main site: /<lang>/blog and below move to the blog host (301). A page re-render
 *     the Worker asks for itself (x-prerender-revalidate) is left alone.
 */

export const BLOG_HOST = "blog.nirdeshona.com";

/** First path segments (after the language) that belong to the main site. tested against src/app. */
export const MAIN_HEADS = new Set([
  "about", "account", "admin", "certificates", "circulars", "community", "contact", "courses", "dashboard", "docs",
  "documents", "embed", "exams", "faq", "forgot-password", "help", "institutions", "leaderboard", "login", "me",
  "messages", "notices", "pricing", "privacy", "quotes", "reset-password", "search", "signup", "sponsor", "study",
  "surveys", "terms", "tools", "tuition", "tutors", "u", "unsubscribe", "verify-login", "welcome", "work-with-us", "write",
]);
const PASS = /^\/(?:_next\/|api\/|cdn-cgi\/)|\.(?:png|svg|ico|webmanifest|txt|xml|js|css|woff2?|jpg|jpeg|webp|avif|map)$/;
const LANG = /^\/(bn|en)(\/.*)?$/;

/**
 * What to do with a request. `{ redirect }` sends the browser elsewhere; `{ path }` serves that
 * internal path; null leaves it alone.
 */
export function blogRoute(hostname, pathname, search, { siteOrigin, revalidate = false }) {
  if (hostname === BLOG_HOST) {
    if (pathname === "/" || pathname === "") return { redirect: `https://${BLOG_HOST}/bn` };
    if (PASS.test(pathname)) return null;
    const m = LANG.exec(pathname);
    if (!m) return { redirect: `${siteOrigin}${pathname}${search}` };
    const lang = m[1];
    const rest = m[2] ?? "";
    const head = rest.split("/")[1] ?? "";
    // Already an internal blog path (links that still carry /blog, the Worker's own re-renders).
    if (head === "blog") return { path: `/${lang}${rest}` };
    if (head === "rss.xml") return null;
    if (MAIN_HEADS.has(head)) return { redirect: `${siteOrigin}${pathname}${search}` };
    return { path: `/${lang}/blog${rest === "/" ? "" : rest}` };
  }
  if (revalidate) return null;
  const m = /^\/(bn|en)\/blog(\/.*)?$/.exec(pathname);
  if (m) return { redirect: `https://${BLOG_HOST}/${m[1]}${m[2] && m[2] !== "/" ? m[2] : ""}${search}`, permanent: true };
  return null;
}
