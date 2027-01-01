/*
 * Nirdeshona service worker: notifications (payloads from src/lib/push) and offline reading.
 * Offline: pages the reader saved (src/lib/offline.ts) are served from the cache only when the
 * network fails; every other request goes to the network exactly as before. Keep OFFLINE and
 * INDEX in step with src/lib/offline.ts.
 */
const OFFLINE = "nd-offline-v1";
const INDEX = "/__offline/index.json";
const ASSET = /^\/(_next\/static|fonts|brand|pwa|api\/media|vendor\/(?:ict|pyodide|sqljs)|code-samples)\//;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      // Navigation preload: the page request starts while the worker wakes, so pages don't wait for it.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return (await event.preloadResponse) || (await fetch(req));
        } catch (err) {
          const cache = await caches.open(OFFLINE);
          return (await cache.match(url.pathname)) || (await offlinePage(cache, url.pathname));
        }
      })(),
    );
    return;
  }
  // Files of saved pages: from the cache when there, else the network (no new caching here).
  if (ASSET.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const hit = (await caches.has(OFFLINE)) ? await (await caches.open(OFFLINE)).match(url.pathname + url.search) : null;
        return hit || fetch(req);
      })(),
    );
  }
});

/** Offline and the page isn't saved: list what is. */
async function offlinePage(cache, path) {
  let list = [];
  try {
    const res = await cache.match(INDEX);
    list = res ? await res.json() : [];
  } catch {}
  const en = path.startsWith("/en");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const items = list
    .sort((a, b) => b.savedAt - a.savedAt)
    .map((p) => `<li><a href="${esc(p.path)}">${esc(p.title)}</a></li>`)
    .join("");
  const t = en
    ? { title: "You're offline", text: "This page isn't saved on this device. Pages you saved for offline reading:", none: "Nothing saved yet. On an article or lesson, tap the cloud button to keep it for offline reading.", retry: "Try again" }
    : { title: "ইন্টারনেট সংযোগ নেই", text: "এই পেজটি এই ডিভাইসে রাখা নেই। অফলাইনে পড়ার জন্য রাখা পেজগুলো:", none: "এখনো কিছু রাখা হয়নি। কোনো লেখা বা পাঠে মেঘ-চিহ্নের বোতাম চাপলে সেটি অফলাইনে পড়া যাবে।", retry: "আবার চেষ্টা করুন" };
  const html = `<!doctype html><html lang="${en ? "en" : "bn"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t.title}</title>
<style>body{margin:0;font-family:"Hind Siliguri",system-ui,sans-serif;background:#f4f4f5;color:#18181b}main{max-width:36rem;margin:0 auto;padding:3rem 1.25rem}
.card{background:#fff;border-radius:1.5rem;padding:1.5rem;box-shadow:0 1px 3px rgba(0,0,0,.08)}h1{font-size:1.5rem;margin:0 0 .5rem}p{color:#52525b;line-height:1.6}
ul{padding:0;list-style:none;margin:1rem 0 0}li a{display:block;padding:.75rem 1rem;border-radius:1rem;background:#f4f4f5;margin-bottom:.5rem;color:#18181b;text-decoration:none;font-weight:600}
button{margin-top:1rem;border:0;border-radius:999px;background:#18181b;color:#fff;padding:.75rem 1.25rem;font:inherit;font-weight:600}
@media (prefers-color-scheme:dark){body{background:#0a0a0a;color:#fafafa}.card{background:#18181b}p{color:#a1a1aa}li a{background:#27272a;color:#fafafa}button{background:#fafafa;color:#0a0a0a}}</style></head>
<body><main><div class="card"><h1>${t.title}</h1><p>${items ? t.text : t.none}</p>${items ? `<ul>${items}</ul>` : ""}<button onclick="location.reload()">${t.retry}</button></div></main></body></html>`;
  return new Response(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: event.data ? event.data.text() : "" };
  }
  const url = data.url || "/";
  event.waitUntil(
    (async () => {
      // Already reading that page? Then the page itself shows it.
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      if (wins.some((w) => w.visibilityState === "visible" && w.focused && new URL(w.url).pathname === url)) return;
      await self.registration.showNotification(data.title || "নির্দেশনা", {
        body: data.body || "",
        tag: data.tag || undefined,
        renotify: Boolean(data.tag),
        icon: "/icon.png",
        badge: "/icon.png",
        data: { url },
      });
    })(),
  );
});

/** Ask the open page to show it itself; true when it did (components/messages/chat-dock.tsx). */
function opened(client, url) {
  return new Promise((done) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => done(true);
    setTimeout(() => done(false), 600);
    client.postMessage({ type: "nd:open", url }, [ch.port2]);
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of wins) {
        if (new URL(w.url).origin === self.location.origin) {
          await w.focus();
          // On phones a chat opens over the page on screen; the page says so, or the address opens as usual.
          if (/\/messages(\/|$)/.test(url) && (await opened(w, url))) return;
          if ("navigate" in w) await w.navigate(url).catch(() => {});
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
