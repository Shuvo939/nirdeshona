import type { DocKind } from "./cv/model";
import { readShelf } from "./cv/store";
import type { TaskId } from "./studios";

/** Work left on this device by the tools: shown on the tools' home as "in progress". */
export type Going = { id: TaskId; /** The person's own words for it, or nothing. */ title: string };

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
    if (doc) out.push({ id, title: text(doc.title || doc.letter.subject || doc.person.name || doc.person.headline) });
  }
  const letter = saved(get, "nd.letter.v1") as { values?: unknown } | null;
  const filled = letter?.values && typeof letter.values === "object" ? Object.values(letter.values).map(text).filter(Boolean) : [];
  if (filled.length) out.push({ id: "letters/write", title: filled[0] });
  const words = text(saved(get, "nd.tools.words.v1"));
  if (words) out.push({ id: "text/count", title: words });
  return out;
}
