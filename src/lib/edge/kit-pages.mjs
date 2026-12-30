/*
 * Pages of the course players (pure; used by cf-worker-entry.mjs, copied next to it at build; tested).
 *   - A copy kept in a data centre is served for its few minutes and not a moment longer: when staff make a lesson Pro, the open
 *     page must be gone everywhere, not shown once more while a new one is made.
 *   - A page that can't be made just now (its text or who may open it can't be read, and there is no earlier copy) says so.
 */

/** The players' homes. Tested against lib/course-kit/kit.ts. */
export const KIT_PATHS = ["/ict", "/english-2nd", "/english-1st"];

export const isKitPage = (pathname) => {
  const p = pathname.replace(/^\/(?:bn|en)(?=\/)/, "");
  return KIT_PATHS.some((k) => p === k || p.startsWith(`${k}/`));
};

const TEXT = {
  bn: { title: "একটু পরে চেষ্টা করো", body: "এই পাতাটি এই মুহূর্তে আনা যাচ্ছে না। তোমার অগ্রগতি ঠিক আছে। এক মিনিট পরে আবার চেষ্টা করো।", again: "আবার চেষ্টা করো", home: "হোমে ফেরো" },
  en: { title: "Try again in a moment", body: "This page can't be fetched right now. Your progress is safe. Please try again in a minute.", again: "Try again", home: "Back to home" },
};

export function laterPage(pathname) {
  const lang = pathname.startsWith("/en") ? "en" : "bn";
  const t = TEXT[lang];
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${t.title}</title><style>:root{color-scheme:light dark}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#f4f4f5;color:#111;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif}main{max-width:26rem;margin:1rem;padding:2.5rem 2rem;background:#fff;border-radius:1.5rem;text-align:center}h1{font-size:1.5rem;margin:0 0 .5rem}p{color:#555;line-height:1.7;margin:0}a{display:inline-block;margin:1.5rem .5rem 0;padding:.7rem 1.4rem;border-radius:999px;font-weight:600;text-decoration:none;color:inherit;border:1px solid #8885}a.go{background:#111;color:#fff;border-color:#111}@media(prefers-color-scheme:dark){body{background:#0a0a0a;color:#f4f4f5}main{background:#18181b}p{color:#a1a1aa}a.go{background:#f4f4f5;color:#111}}</style></head><body><main><h1>${t.title}</h1><p>${t.body}</p><a class="go" href="">${t.again}</a><a href="/${lang}">${t.home}</a></main></body></html>`;
  return new Response(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "retry-after": "60" } });
}
