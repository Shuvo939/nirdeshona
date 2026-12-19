/*
 * Documentation bodies, server-only. Bodies are kept out of the modules most routes import (see
 * scripts/docs/build.mjs) so the Worker bundle doesn't grow with the documentation:
 *   - public sections: public/_docs/bodies.json, read through the ASSETS binding on Workers and
 *     from disk elsewhere (next build — where the public pages are prerendered —, next start, tests);
 *   - team sections: team.generated.ts, imported only when a team body is needed (never public).
 * Each source is read once per isolate.
 */
import "server-only";

import type { Locale } from "@/lib/i18n/config";
import { bindings } from "@/lib/env";

import { docHref, pagesOf } from "./index";
import { plainText } from "./plain-text";
import type { SearchEntry } from "./search";
import { sectionOf, type DocSection } from "./sections";
import type { DocMeta, DocPage } from "./types";

type Assets = { fetch(input: string): Promise<Response> };
type Bodies = Record<string, string>;

let publicBodies: Promise<Bodies> | null = null;
let teamBodies: Promise<Bodies> | null = null;

async function readPublic(): Promise<Bodies> {
  const assets = (bindings() as { ASSETS?: Assets }).ASSETS;
  if (assets) {
    const res = await assets.fetch("https://assets.local/_docs/bodies.json");
    if (!res.ok) throw new Error(`docs bodies: ASSETS ${res.status}`);
    return (await res.json()) as Bodies;
  }
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  return JSON.parse(await readFile(join(process.cwd(), "public", "_docs", "bodies.json"), "utf8")) as Bodies;
}

/** Memoised per isolate; a failed read is not cached, so the next request tries again. */
function bodies(team: boolean): Promise<Bodies> {
  if (team) return (teamBodies ??= import("./team.generated").then((m) => m.TEAM_BODIES));
  return (publicBodies ??= readPublic().catch((err) => {
    publicBodies = null;
    throw err;
  }));
}

const keyOf = (p: DocMeta) => `${p.locale}/${p.section}/${p.slug}`;
const isTeam = (section: string) => !!sectionOf(section)?.team;

/** The page with its body. */
export async function readDoc(meta: DocMeta): Promise<DocPage> {
  const map = await bodies(isTeam(meta.section));
  return { ...meta, body: map[keyOf(meta)] ?? "" };
}

/** The search index of the given sections in a language (title, headings, description, body text). */
export async function searchIndex(locale: Locale, sections: DocSection[]): Promise<SearchEntry[]> {
  const maps = new Map<boolean, Bodies>();
  for (const team of new Set(sections.map((s) => s.team))) maps.set(team, await bodies(team));
  return sections.flatMap((s) =>
    pagesOf(locale, s.id).map((p) => ({
      href: docHref(locale, p),
      title: p.title,
      section: s.title[locale],
      description: p.description,
      headings: p.headings.map((h) => ({ id: h.id, text: h.text })),
      text: plainText(maps.get(s.team)?.[keyOf(p)] ?? "").slice(0, 6000),
    })),
  );
}

/** Bodies of the public pages of a language, by "section/slug" (for the site search). */
export async function publicBodiesOf(locale: Locale): Promise<Map<string, string>> {
  const map = await bodies(false);
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(map)) if (k.startsWith(`${locale}/`)) out.set(k.slice(locale.length + 1), v);
  return out;
}
