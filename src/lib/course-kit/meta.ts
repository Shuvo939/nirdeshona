import type { Metadata } from "next";

import type { KitContent } from "./content";
import { pageFacts } from "./facts";

/** A course page's title and address. Search engines may list it from the moment the course is published in the admin; nothing in the code decides that. */
export async function kitMeta(c: KitContent, lang: string, path: string, title: string, description: string): Promise<Metadata> {
  const facts = await pageFacts(c.kit.id);
  return {
    title,
    description,
    alternates: { canonical: `/${lang}${c.kit.path}${path}` },
    ...(facts?.status !== "published" && { robots: { index: false } }),
  };
}
