import { createHash } from "node:crypto";

import { lessonKeyIn, slimChallenge, slimUnits, unitKey } from "../../src/lib/course-kit/content";
import { fileName, wrap, type FileKind, type Index } from "../../src/lib/course-kit/format";
import { written, type Source } from "./sources";

/** Every word of a text once: the search asks which words are there, not where, and the file is a third of the size. */
const words = (flat: string) => ` ${[...new Set(flat.trim().split(" "))].join(" ")} `;

/** A course as files (src/lib/course-kit/format.ts): names with the hash of what is in them, and the index that names them all. */
export async function pack(source: Source): Promise<{ files: Map<string, string>; index: string }> {
  const kit = source.def.kit;
  const course = written(source);
  const files = new Map<string, string>();
  const put = (kind: FileKind, id: string, data: unknown) => {
    const text = wrap(kind, id, data);
    const hash = createHash("sha256").update(text).digest("base64url").replace(/[-_]/g, "").slice(0, 16);
    files.set(fileName(kit.id, kind, id, hash), text);
    return hash;
  };
  const units: Index["units"] = [];
  for (const [i, u] of slimUnits(kit, source.units, source.board).entries()) {
    const raw = source.units[i];
    units.push({
      ...u,
      ...(u.cq || u.short ? { bank: put("bank", String(u.n), await course.bank(u.n)) } : {}),
      lessons: await Promise.all(
        u.lessons.map(async (l, at) => {
          const key = lessonKeyIn(kit, raw, raw.lessons[at]);
          const past = source.board?.[key];
          return { ...l, ...(past?.length ? { past: put("board", key, past) } : {}), text: put("lesson", key, await course.lesson(key)), q: put("checks", key, await course.checks(key)) };
        }),
      ),
    });
    const slugs = raw.lessons.map((l) => l.slug);
    if (new Set(slugs).size !== slugs.length || slugs.includes("test")) throw new Error(`${unitKey(kit, u.n)}: two lessons with one address`);
  }
  const items: Index["items"] = source.items.map(({ sets, ...item }) => ({
    ...item,
    rows: sets.map(({ slug, key, title, level, use, unit, paper, answers }, i) => ({ slug, key, title, level, n: i + 1, ...(use ? { use } : {}), ...(unit ? { unit } : {}), paper: put("set", slug, paper), answers: put("answers", slug, answers) })),
  }));
  const entries = (await course.entries()).map((e) => ({ ...e, text: { ...e.text, body: words(e.text.body) } }));
  const challenges = source.challenges?.map((c) => ({ ...slimChallenge(c), file: put("challenge", c.key, c) }));
  const index: Index = { units, items, ...(challenges ? { challenges } : {}), search: put("search", "all", entries), sheet: put("sheet", "all", await course.sheet()) };
  return { files, index: put("index", "all", index) };
}
