import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

/** Plain module (no "use client") so server pages can build post links too. */
export const postHref = (locale: Locale, p: { sectionSlug: string; categorySlug: string | null; slug: string }) => href(locale, `/${p.sectionSlug}/${p.categorySlug ?? "general"}/${p.slug}`);
