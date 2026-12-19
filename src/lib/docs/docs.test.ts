import { execFileSync } from "node:child_process";

import { describe, expect, it, vi } from "vitest";

import {
  canRead,
  DOC_SECTIONS,
  docHref,
  getDoc,
  navFor,
  neighbours,
  searchDocs,
  snippet,
} from "./index";
import { DOC_PAGES } from "./pages.generated";
import { readDoc, searchIndex } from "./server";

vi.mock("server-only", () => ({}));

describe("docs content", () => {
  it("generated file matches content/docs", () => {
    expect(() =>
      execFileSync("node", ["scripts/docs/build.mjs", "--check"], {
        stdio: "pipe",
      }),
    ).not.toThrow();
  });

  it("every page belongs to a known section", () => {
    for (const p of DOC_PAGES)
      expect(
        DOC_SECTIONS.some((s) => s.id === p.section),
        `${p.locale}/${p.section}`,
      ).toBe(true);
  });

  it("public pages exist in both languages; team pages are English", () => {
    for (const s of DOC_SECTIONS) {
      const bn = DOC_PAGES.filter(
        (p) => p.locale === "bn" && p.section === s.id,
      )
        .map((p) => p.slug)
        .sort();
      const en = DOC_PAGES.filter(
        (p) => p.locale === "en" && p.section === s.id,
      )
        .map((p) => p.slug)
        .sort();
      expect(en.length, s.id).toBeGreaterThan(0);
      if (s.team) expect(bn, s.id).toEqual([]);
      else expect(bn, s.id).toEqual(en);
    }
  });

  it("links to other docs pages resolve", async () => {
    for (const meta of DOC_PAGES) {
      const p = await readDoc(meta);
      expect(p.body.length, `${p.locale}/${p.section}/${p.slug} body`).toBeGreaterThan(20);
      for (const m of p.body.matchAll(
        /\]\(\/docs\/(team\/)?([\w-]+)\/([\w-]+)(?:#[^)]*)?\)/g,
      )) {
        const section = DOC_SECTIONS.find((s) => s.id === m[2]);
        expect(section, `${p.locale}/${p.slug} → ${m[0]}`).toBeTruthy();
        expect(!!m[1], `${p.locale}/${p.slug} → ${m[0]} (team prefix)`).toBe(
          !!section?.team,
        );
        expect(
          getDoc(p.locale as "bn" | "en", m[2], m[3]),
          `${p.locale}/${p.slug} → ${m[0]}`,
        ).not.toBeNull();
      }
    }
  });

  it("heading ids are unique within a page", () => {
    for (const p of DOC_PAGES) {
      const ids = p.headings.map((h) => h.id);
      expect(new Set(ids).size, p.slug).toBe(ids.length);
    }
  });
});

describe("docs helpers", () => {
  it("team pages fall back to English for Bangla readers", () => {
    const d = getDoc("bn", "developers", "architecture");
    expect(d?.fallback).toBe(true);
    expect(docHref("bn", { section: "developers", slug: "architecture" })).toBe(
      "/bn/docs/team/developers/architecture",
    );
    expect(docHref("en", { section: "learners", slug: "exams" })).toBe(
      "/en/docs/learners/exams",
    );
  });

  it("only staff read team sections", () => {
    const editors = DOC_SECTIONS.find((s) => s.id === "editors");
    const devs = DOC_SECTIONS.find((s) => s.id === "developers");
    expect(canRead(editors, null)).toBe(false);
    expect(canRead(editors, "teacher")).toBe(false);
    expect(canRead(editors, "editor")).toBe(true);
    expect(canRead(devs, "editor")).toBe(false);
    expect(canRead(devs, "super_admin")).toBe(true);
    expect(canRead(DOC_SECTIONS[0], null)).toBe(true);
  });

  it("public neighbours never lead into team pages", () => {
    const last = navFor("en")
      .filter((s) => !s.team)
      .at(-1)!;
    const page = getDoc("en", last.id, last.pages.at(-1)!.slug)!.page;
    expect(neighbours("en", page, "super_admin").next).toBeNull();
  });

  it("search ranks titles first and finds Bangla", async () => {
    const idx = await searchIndex(
      "bn",
      DOC_SECTIONS.filter((s) => !s.team),
    );
    expect(searchDocs(idx, "সার্টিফিকেট")[0].entry.href).toBe(
      "/bn/docs/learners/courses",
    );
    const en = await searchIndex("en", DOC_SECTIONS);
    expect(searchDocs(en, "csv import")[0].entry.href).toBe(
      "/en/docs/teachers/question-bank",
    );
    expect(searchDocs(en, "zzzz-nothing")).toEqual([]);
    expect(snippet("a long text about exams and more", "exams")).toContain(
      "exams",
    );
  });
});

describe("docs bodies", () => {
  it("team bodies never reach the public file, and the build's team list matches", async () => {
    const { TEAM_SECTIONS } = await import("../../../scripts/docs/build.mjs");
    expect([...TEAM_SECTIONS].sort()).toEqual(DOC_SECTIONS.filter((s) => s.team).map((s) => s.id).sort());
    const { readFileSync } = await import("node:fs");
    const pub = JSON.parse(readFileSync("public/_docs/bodies.json", "utf8")) as Record<string, string>;
    const keys = Object.keys(pub);
    expect(keys.length).toBeGreaterThan(10);
    for (const k of keys) expect(TEAM_SECTIONS, k).not.toContain(k.split("/")[1]);
  });
});

describe("docs plain text", () => {
  it("matches the build script's rules", async () => {
    const { plainText: build } = await import("../../../scripts/docs/build.mjs");
    const { plainText } = await import("./plain-text");
    const md = "# Title\n\nSee [the guide](/docs/x) and `code`.\n\n```bash\nnpm test\n```\n\n> [!TIP]\n> **Bold** ![img](/a.png) — done.";
    expect(plainText(md)).toBe(build(md));
    expect(plainText(md)).toBe("Title See the guide and code . Bold — done.");
  });
});
