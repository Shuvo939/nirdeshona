import "server-only";

import { cache } from "react";

import { lessonKeyIn, type KitContent, type KitDef } from "./content";
import { readFile } from "./files";
import { fileName, FORMAT, pointerName, unwrap, type FileKind, type Files, type Index, type Pointer } from "./format";
import { findSet, type SetItem } from "./sets";

/** Marks a set: the course's own rules (code) over the set's answers (its file). */
export type Marker = (item: SetItem, answers: unknown, given: string[]) => { right: number; total: number };

/** A course's texts can't be read just now. Nothing is guessed: a page fails (its last good copy stays), an API says "try again" (./api.ts). */
export class CourseFileError extends Error {}
const failing = <T>(work: Promise<T>) =>
  work.catch((err: unknown) => {
    throw err instanceof CourseFileError ? err : new CourseFileError(err instanceof Error ? err.message : String(err), { cause: err });
  });

/** Which index is live, as it is this moment. */
export const readPointer = (kit: string) =>
  failing(
    (async (): Promise<Pointer> => {
      const name = pointerName(kit);
      const text = await readFile(name);
      const p = text === null ? null : (JSON.parse(text) as Pointer);
      if (p?.v !== FORMAT || !p.index) throw new Error(`course file ${name} is missing or of another format`);
      return p;
    })(),
  );
const fresh = cache(readPointer);

const memory = new Map<string, { at: number; index: string }>();
/** Up to a minute old, and still the last one known when it can't be read now: for APIs, whose answers are not kept. */
async function remembered(kit: string): Promise<string> {
  const had = memory.get(kit);
  if (had && Date.now() - had.at < 60_000) return had.index;
  try {
    const { index } = await readPointer(kit);
    memory.set(kit, { at: Date.now(), index });
    return index;
  } catch (err) {
    if (had) return had.index;
    throw err;
  }
}

const open = cache(<K extends FileKind>(kit: string, kind: K, id: string, hash: string): Promise<Files[K]> => {
  const name = fileName(kit, kind, id, hash);
  return failing(readFile(name).then((text) => unwrap(name, text, kind, id)));
}) as <K extends FileKind>(kit: string, kind: K, id: string, hash: string) => Promise<Files[K]>;

/** An index never changes, so what is made from it is kept as long as the Worker lives (the last two of each course). */
const made = new Map<string, KitContent>();

export async function readIndex(kit: string, hash: string): Promise<Index> {
  return open(kit, "index", "all", hash);
}

/**
 * A course whose texts are files (./format.ts). A page is kept for long, so it is made from what is live this very moment;
 * `ofApi` allows an index up to a minute old.
 */
export async function fileCourse(def: KitDef, mark: Marker | null, ofApi = false): Promise<KitContent> {
  const id = def.kit.id;
  const hash = ofApi ? await remembered(id) : (await fresh(id)).index;
  const had = made.get(`${id}:${hash}`);
  if (had) return had;
  const course = courseOf(def, mark, await readIndex(id, hash));
  const older = [...made.keys()].filter((k) => k.startsWith(`${id}:`));
  if (older.length > 1) made.delete(older[0]);
  made.set(`${id}:${hash}`, course);
  return course;
}

function courseOf(def: KitDef, mark: Marker | null, index: Index): KitContent {
  const id = def.kit.id;
  const gone = (what: string) => new Error(`${id}: no ${what}`);
  // Hashes stay here: a page or an API never sends them.
  const files = new Map<string, Index["units"][number]["lessons"][number]>(index.units.flatMap((u) => u.lessons.map((l) => [lessonKeyIn(def.kit, u, l), l] as const)));
  const banks = new Map(index.units.map((u) => [u.n, u.bank]));
  const tasks = new Map((index.challenges ?? []).map((c) => [c.key, c.file]));
  const sets = new Map(index.items.flatMap((i) => i.rows.map((r) => [r.slug, r] as const)));
  let searched: Promise<Files["search"]> | null = null;
  const course: KitContent = {
    ...def,
    units: index.units.map(({ bank: _b, lessons, ...u }) => ({ ...u, lessons: lessons.map(({ text: _t, q: _q, past: _p, ...l }) => l) })),
    challenges: (index.challenges ?? []).map(({ file: _f, ...c }) => c),
    lesson: async (key) => {
      const f = files.get(key);
      if (!f) throw gone(`lesson ${key}`);
      return open(id, "lesson", key, f.text);
    },
    checks: async (key) => {
      const f = files.get(key);
      if (!f) throw gone(`lesson ${key}`);
      return open(id, "checks", key, f.q);
    },
    board: async (key) => {
      const f = files.get(key);
      if (!f) throw gone(`lesson ${key}`);
      return f.past ? open(id, "board", key, f.past) : [];
    },
    challenge: async (key) => {
      const h = tasks.get(key);
      if (!h) throw gone(`challenge ${key}`);
      return open(id, "challenge", key, h);
    },
    bank: async (n) => {
      const h = banks.get(n);
      return h ? open(id, "bank", String(n), h) : {};
    },
    // Read once per Worker: a search asks for all of it.
    entries: () =>
      (searched ??= open(id, "search", "all", index.search).catch((err) => {
        searched = null;
        throw err;
      })),
    sheet: () => open(id, "sheet", "all", index.sheet),
    ...(mark && index.items.length
      ? {
          sets: {
            items: index.items.map((i) => ({ ...i, rows: i.rows.map(({ paper: _p, answers: _a, ...r }) => r) })),
            paper: async (slug) => {
              const r = sets.get(slug);
              if (!r) throw gone(`set ${slug}`);
              return open(id, "set", slug, r.paper);
            },
            mark: async (slug, given) => {
              const f = findSet(course.sets, slug);
              const r = sets.get(slug);
              if (!f || !r) throw gone(`set ${slug}`);
              return mark(f.item, await open(id, "answers", slug, r.answers), given);
            },
          },
        }
      : {}),
  };
  return course;
}
