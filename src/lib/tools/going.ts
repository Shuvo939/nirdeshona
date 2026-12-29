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
export function goingWork(get: (key: string) => string | null): Going[] {
  const out: Going[] = [];
  const cv = saved(get, "nd.cv.v1") as { name?: unknown; headline?: unknown; objective?: unknown } | null;
  const cvTitle = cv && (text(cv.name) || text(cv.headline) || text(cv.objective));
  if (cvTitle) out.push({ id: "cv/make", title: cvTitle });
  const letter = saved(get, "nd.letter.v1") as { values?: unknown } | null;
  const filled = letter?.values && typeof letter.values === "object" ? Object.values(letter.values).map(text).filter(Boolean) : [];
  if (filled.length) out.push({ id: "letters/write", title: filled[0] });
  const words = text(saved(get, "nd.tools.words.v1"));
  if (words) out.push({ id: "text/count", title: words });
  return out;
}
