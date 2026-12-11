/*
 * The documentation (content/docs → pages.generated.ts). Pure: no server imports, so the search
 * index, navigation and tests share it. Team sections are written in English (the admin panel's
 * language); a Bangla reader gets the English page with a note.
 */
import { roleAtLeast, type Role } from "@/lib/auth/roles";
import type { Locale } from "@/lib/i18n/config";

import { DOC_PAGES } from "./pages.generated";
import { plainText } from "./plain-text";
import { DOC_SECTIONS, sectionOf, type DocSection } from "./sections";
import type { SearchEntry } from "./search";
import type { DocPage } from "./types";

export type { DocPage, DocSection };
export { DOC_SECTIONS, sectionOf };
export { searchDocs, snippet, type SearchEntry } from "./search";

export type NavPage = { slug: string; title: string; href: string };
export type NavSection = {
  id: string;
  team: boolean;
  min: Role;
  icon: DocSection["icon"];
  title: string;
  pages: NavPage[];
};

export function docHref(
  locale: Locale,
  p: { section: string; slug: string },
): string {
  return sectionOf(p.section)?.team
    ? `/${locale}/docs/team/${p.section}/${p.slug}`
    : `/${locale}/docs/${p.section}/${p.slug}`;
}

export function sectionHref(locale: Locale, id: string): string {
  return sectionOf(id)?.team
    ? `/${locale}/docs/team/${id}`
    : `/${locale}/docs/${id}`;
}

/** Pages of one section in reading order, in the reader's language or else English. */
export function pagesOf(locale: Locale, section: string): DocPage[] {
  const own = DOC_PAGES.filter(
    (p) => p.locale === locale && p.section === section,
  );
  if (own.length) return own;
  return DOC_PAGES.filter((p) => p.locale === "en" && p.section === section);
}

export function getDoc(
  locale: Locale,
  section: string,
  slug: string,
): { page: DocPage; fallback: boolean } | null {
  const own = DOC_PAGES.find(
    (p) => p.locale === locale && p.section === section && p.slug === slug,
  );
  if (own) return { page: own, fallback: false };
  const en = DOC_PAGES.find(
    (p) => p.locale === "en" && p.section === section && p.slug === slug,
  );
  return en ? { page: en, fallback: locale !== "en" } : null;
}

export function navFor(locale: Locale): NavSection[] {
  return DOC_SECTIONS.map((s) => ({
    id: s.id,
    team: s.team,
    min: s.min,
    icon: s.icon,
    title: s.title[locale],
    pages: pagesOf(locale, s.id).map((p) => ({
      slug: p.slug,
      title: p.title,
      href: docHref(locale, p),
    })),
  })).filter((s) => s.pages.length);
}

export const canRead = (
  s: DocSection | undefined,
  role: Role | null | undefined,
) => !!s && (!s.team || (!!role && roleAtLeast(role, s.min)));

/** Previous and next page within the same group (public pages, or the team pages the reader may see). */
export function neighbours(
  locale: Locale,
  page: DocPage,
  role?: Role | null,
): { prev: DocPage | null; next: DocPage | null } {
  const team = !!sectionOf(page.section)?.team;
  const list = DOC_SECTIONS.filter(
    (s) => s.team === team && (!team || canRead(s, role)),
  ).flatMap((s) => pagesOf(locale, s.id));
  const i = list.findIndex(
    (p) => p.section === page.section && p.slug === page.slug,
  );
  return {
    prev: i > 0 ? list[i - 1] : null,
    next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
  };
}

export function searchIndex(
  locale: Locale,
  sections: DocSection[],
): SearchEntry[] {
  return sections.flatMap((s) =>
    pagesOf(locale, s.id).map((p) => ({
      href: docHref(locale, p),
      title: p.title,
      section: s.title[locale],
      description: p.description,
      headings: p.headings.map((h) => ({ id: h.id, text: h.text })),
      text: plainText(p.body).slice(0, 6000),
    })),
  );
}
