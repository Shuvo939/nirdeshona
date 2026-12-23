import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * A separate address for the blog, only if NEXT_PUBLIC_BLOG_URL asks for one. By default the blog
 * is /<lang>/blog on the main site; blog.nirdeshona.com still serves its old links.
 */
export const BLOG_ORIGIN =
  process.env.NEXT_PUBLIC_BLOG_URL ?? "";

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
