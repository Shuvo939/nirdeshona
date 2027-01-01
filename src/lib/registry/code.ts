import "server-only";

import { about, faq, privacy, terms, type PolicyDoc } from "@/content/pages";
import { progress } from "@/content/progress";
import { docHref, sectionOf } from "@/lib/docs";
import { DOC_PAGES } from "@/lib/docs/pages.generated";
import { publicBodiesOf } from "@/lib/docs/server";
import { KB } from "@/lib/help/kb";
import type { Locale } from "@/lib/i18n/config";
import { ictBn, ictEn } from "@/lib/i18n/ict";
import { studioText } from "@/lib/i18n/studios";
import { kitContent } from "@/lib/course-kit/all";
import { ALL_RULES } from "@/lib/help/grammar";
import { LAB_LIST } from "@/lib/ict/labs";
import { CHAPTER_SLUGS } from "@/lib/ict/lesson-path";
import { letterPath, LETTERS } from "@/lib/tools/letters";
import { studioPath, STUDIO_SLUGS, taskPath, TASKS, tasksOf } from "@/lib/tools/studios";

import { PAGES } from "./pages";
import type { Connector, Doc } from "./types";

/* Content that lives in the code: it changes with a release, and is matched after every release and once a day. */

const ENGLISH = ["eng2", "eng1"] as const;
const both = (make: (l: Locale) => Omit<Doc, "locale">): Doc[] => (["bn", "en"] as const).map((locale) => ({ ...make(locale), locale }));
const wanted = (docs: Doc[], refs: string[] | null) => (refs ? docs.filter((d) => refs.includes(d.ref)) : docs);
const policy = (p: PolicyDoc) => [p.intro, ...p.summary, ...p.sections.flatMap((s) => [s.title, ...s.body])].join("\n");

const tool: Connector = {
  kind: "tool", label: "Tools", tables: [], who: "Everybody",
  read: async (refs) =>
    wanted(
      [
        ...TASKS.flatMap((t) => both((l) => ({ ref: t.id, access: "all", title: studioText(l).tasks[t.id].name, sub: studioText(l).tasks[t.id].text, body: t.words, path: taskPath(t.id) }))),
        ...LETTERS.flatMap((x) => both((l) => ({ ref: `letter:${x.key}`, access: "all", title: x[l], sub: studioText(l).tasks["letters/write"].name, body: x.words, path: letterPath(x.key) }))),
        ...STUDIO_SLUGS.filter((s) => tasksOf(s).length > 1).flatMap((s) => both((l) => ({ ref: `studio:${s}`, access: "all", title: studioText(l).studios[s].name, sub: studioText(l).studios[s].text, path: studioPath(s) }))),
      ],
      refs,
    ),
};

const guide: Connector = {
  kind: "guide", label: "Documentation", tables: [], who: "Everybody; the team's part: nobody",
  read: async (refs) => {
    const out: Doc[] = [];
    for (const locale of ["bn", "en"] as const) {
      const bodies = await publicBodiesOf(locale);
      for (const p of DOC_PAGES.filter((x) => x.locale === locale && !sectionOf(x.section)?.team))
        out.push({ ref: `${p.section}/${p.slug}`, locale, access: "all", title: p.title, sub: p.description, body: `${p.headings.map((h) => h.text).join(" · ")}\n${bodies.get(`${p.section}/${p.slug}`) ?? ""}`, path: docHref(locale, p).replace(/^\/(?:bn|en)/, "") });
    }
    return wanted(out, refs);
  },
};

const lab: Connector = {
  kind: "ict-lab", label: "Course labs", tables: [], who: "Everybody (some open with Pro)",
  read: async (refs) =>
    wanted(LAB_LIST.flatMap((x) => both((l) => ({ ref: x.id, access: "all", title: (l === "bn" ? ictBn : ictEn).labNames[x.id] ?? x.id, sub: (l === "bn" ? ictBn : ictEn).labText[x.id], path: `/ict/lab/${x.id}`, level: "hsc", subject: "ict", chapter: CHAPTER_SLUGS[x.chapter - 1] }))).concat(...(await Promise.all(ENGLISH.map(async (id) => {
      const c = await kitContent(id, true);
      const ids = c.labs?.map((x) => x.id) ?? c.homeLabs;
      return ids.flatMap((x) => both((l) => ({ ref: `${id}:${x}`, access: "all", title: c.labels(l).labNames[x] ?? x, sub: c.labels(l).labText[x], path: `${c.kit.path}/lab/${x}`, level: "hsc", subject: c.kit.subject })));
    })))), refs),
};
/** The rules behind the answers of the English courses' practice: a line each, and the lesson that teaches it. */
const rule: Connector = {
  kind: "rule", label: "Grammar rules", tables: [], who: "Everybody: the rule in a line, the lesson behind it opens as the course says",
  read: async (refs) => wanted(ALL_RULES.map((r) => ({ ref: r.ref, locale: "bn" as const, alone: true, access: "all" as const, title: r.name, sub: r.course, body: r.why, path: r.path, level: "hsc", subject: "english" })), refs),
};
const ictChallenge: Connector = {
  kind: "ict-challenge", label: "ICT challenges", tables: [], who: "Everybody: the task, never its solution",
  read: async (refs) => wanted((await kitContent("ict", true)).challenges.map((c) => ({ ref: c.key, locale: "bn" as const, alone: true, access: "all" as const, title: c.title, sub: ictBn.challenges, body: c.md, path: `/ict/challenges/${c.key}`, level: "hsc", subject: "ict", chapter: CHAPTER_SLUGS[c.chapter - 1] })), refs),
};

/** Short exact answers about the site (lib/help/kb.ts) and the questions of the FAQ page. */
const answer: Connector = {
  kind: "answer", label: "Common questions", tables: [], who: "Everybody",
  read: async (refs) =>
    wanted(
      [
        ...KB.flatMap((k) => both((l) => ({ ref: k.id, access: "all", title: k[l].q, body: `${k[l].a}\n${k.keys.join(" ")}`, path: "/help" }))),
        ...(["bn", "en"] as const).flatMap((locale) => faq[locale].groups.flatMap((g, i) => g.items.map((x, j): Doc => ({ ref: `faq:${i}.${j}`, locale, access: "all", title: x.q, sub: g.title, body: x.a, path: "/faq" })))),
      ],
      refs,
    ),
};

const page: Connector = {
  kind: "page", label: "Pages and policies", tables: [], who: "Everybody",
  read: async (refs) => {
    const text = (path: string, l: Locale) => (path === "/privacy" ? policy(privacy[l]) : path === "/terms" ? policy(terms[l]) : path === "/about" || path === "/progress" ? JSON.stringify(path === "/about" ? about[l] : progress[l]).replace(/[{}[\]"]+/g, " ") : null);
    return wanted(PAGES.flatMap((p) => both((l) => ({ ref: p.path, access: "all", title: p[l][0], sub: p[l][1], body: text(p.path, l), path: p.path }))), refs);
  },
};

export const CODE_CONNECTORS: Connector[] = [tool, guide, lab, rule, ictChallenge, answer, page];
