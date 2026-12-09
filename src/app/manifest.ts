import type { MetadataRoute } from "next";

import { site } from "@/config/site";
import { getDict } from "@/lib/i18n/dict";

/*
 * Web app manifest (/manifest.webmanifest): lets phones install the site to the home screen.
 * On iPhone that is also what turns on web push (Safari only allows it for installed sites).
 * Paths are locale-free: the proxy sends them to the reader's last language.
 */
export default function manifest(): MetadataRoute.Manifest {
  const t = getDict("bn");
  return {
    id: "/",
    name: site.nameBn,
    short_name: site.nameBn,
    description: t.tagline,
    lang: "bn",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["education", "books", "lifestyle"],
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: t.messages.title, url: "/messages", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
      { name: t.nav.exams, url: "/exams", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
