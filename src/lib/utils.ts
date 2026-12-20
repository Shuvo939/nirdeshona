import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * The blog's own address (blog.nirdeshona.com) on the live site; empty elsewhere (local, tests,
 * staging), where the blog stays at /<lang>/blog. cf-worker-entry.mjs serves it.
 */
export const BLOG_ORIGIN =
  process.env.NEXT_PUBLIC_BLOG_URL ?? ((process.env.NEXT_PUBLIC_SITE_URL ?? "https://nirdeshona.com") === "https://nirdeshona.com" ? "https://blog.nirdeshona.com" : "");

/** "/blog/…" → the blog's own address when it has one (blog.nirdeshona.com/<lang>/…). */
export function blogUrl(locale: string, path: string): string | null {
  if (!BLOG_ORIGIN || !(path === "/blog" || path.startsWith("/blog/") || path.startsWith("/blog?") || path.startsWith("/blog#"))) return null;
  return `${BLOG_ORIGIN}/${locale}${path.slice(5)}`;
}

/** A full address for metadata, feeds and sitemaps: the blog's own host, else the main site. */
export function absoluteUrl(locale: string, path: string): string {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://nirdeshona.com").replace(/\/$/, "");
  return blogUrl(locale, path) ?? `${site}/${locale}${path === "/" ? "" : path}`;
}

/** Locale-prefixed internal link (blog pages: their own address). */
export function href(locale: string, path: string): string {
  return blogUrl(locale, path) ?? `/${locale}${path === "/" ? "" : path}`;
}
