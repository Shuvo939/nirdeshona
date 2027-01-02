import type { Metadata } from "next";

import { breadcrumbLd } from "@/lib/seo/json-ld";

import type { KitContent, Unit } from "./content";
import { pageFacts } from "./facts";

/** A course page's title and address. Search engines may list it from the moment the course is published in the admin; nothing in the code decides that. */
export async function kitMeta(c: KitContent, lang: string, path: string, title: string, description: string): Promise<Metadata> {
  const facts = await pageFacts(c.kit.id);
  return {
    title,
    description,
    alternates: { canonical: `/${lang}${c.kit.path}${path}`, languages: { bn: `/bn${c.kit.path}${path}`, en: `/en${c.kit.path}${path}` } },
    ...(facts?.status !== "published" && { robots: { index: false } }),
  };
}

/** What a search result says under a lesson: its English name, which many type, and what one can do after it. */
export function lessonAbout(l: { title: string; en: string }, objectives: string[]): string {
  const name = l.en && !l.title.toLowerCase().includes(l.en.toLowerCase()) ? `${l.en[0].toUpperCase()}${l.en.slice(1)}. ` : "";
  return `${name}${objectives.map((o) => o.replace(/[।.]\s*$/, "")).join("; ")}।`;
}

/** Course, chapter and lesson for search engines only; the pages show no such line (Shuvo's rule). */
export function placeLd(c: KitContent, lang: string, unit: Unit, lesson?: { title: string; slug: string }) {
  const base = `/${lang}${c.kit.path}`;
  return breadcrumbLd([
    { label: c.labels(lang === "en" ? "en" : "bn").name, href: base },
    { label: unit.title, href: `${base}/${unit.slug}` },
    ...(lesson ? [{ label: lesson.title, href: `${base}/${unit.slug}/${lesson.slug}` }] : []),
  ]);
}
