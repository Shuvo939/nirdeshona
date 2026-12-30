import { isBlank, type DocKind } from "./cv/model";
import { readShelf } from "./cv/store";
import { findLetter, letterPath } from "./letters";
import { lettersKept, readLetters } from "./letters/build";
import { PACK_KEY, parsePacks, readyCount } from "./pack/model";
import type { TaskId } from "./studios";
import { nameOf, readWritings } from "./writing/shelf";

/** Work left on this device by the tools: shown on the tools' home as "in progress". */
export type Going = { id: TaskId; /** The person's own words for it, or nothing. */ title: string; /** A page under the task. */ path?: string };

const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 60) : "");

function saved(get: (key: string) => string | null, key: string): unknown {
  try {
    return JSON.parse(get(key) ?? "null");
  } catch {
    return null;
  }
}

/** `get` reads this device's storage. Anything broken or empty is left out. */
export function goingWork(get: (key: string) => string | null, userId?: string | null): Going[] {
  const out: Going[] = [];
  const shelf = readShelf(get, userId);
  for (const [kind, id] of [["cv", "cv/make"], ["biodata", "cv/biodata"], ["letter", "cv/cover-letter"]] as [DocKind, TaskId][]) {
    const doc = shelf.docs.find((d) => d.kind === kind && d.id === shelf.open[kind]);
    if (doc && !isBlank(doc)) out.push({ id, title: text(doc.title || doc.letter.subject || doc.person.name || doc.person.headline) });
  }
  const letters = readLetters(get);
  const [last] = lettersKept(letters);
  const ready = last && findLetter(last.key);
  if (ready) out.push({ id: "letters/write", title: text(last.own?.subject) || ready[last.lang], path: letterPath(last.key) });
  const cover = saved(get, "nd.cover.v1") as { f?: { title?: unknown; name?: unknown } } | null;
  const covered = text(cover?.f?.title) || text(cover?.f?.name);
  if (covered) out.push({ id: "letters/cover", title: covered });
  const [pack] = parsePacks(saved(get, PACK_KEY)).sort((a, b) => b.at - a.at);
  if (pack && readyCount(pack) < pack.items.length) out.unshift({ id: "letters/pack", title: text(pack.name) });
  const writing = readWritings(get);
  const written = writing?.docs.find((d) => d.id === writing.open);
  if (written?.text.trim()) out.push({ id: "text/count", title: text(nameOf(written)) });
  return out;
}
