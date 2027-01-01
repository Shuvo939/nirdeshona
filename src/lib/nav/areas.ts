/*
 * The main site's pages beside a sidebar on computers (components/layout/area-shell.tsx): each area has one menu
 * at the left and one column at the right. Pages that need the whole width (home, sign-in, an exam being taken,
 * certificates, search) and pages with a frame of their own are in no area.
 */
export type AreaId = "learn" | "info" | "people";
export type Place = { area: AreaId; /** The page brings its own right-hand column (ui/side-shell.tsx SideRight). */ ownRight: boolean };

const RULES: [RegExp, AreaId][] = [
  [/^\/exams(?!\/attempt)(\/|$)/, "learn"],
  [/^\/(circulars|courses|study|institutions)(\/|$)/, "learn"],
  [/^\/(notices|surveys|contact|about|faq|progress|pricing|work-with-us|privacy|terms)(\/|$)/, "info"],
  [/^\/documents(\/[^/]+)?$/, "info"],
  [/^\/leaderboard$/, "people"],
];
/* An exam and the practice page have a column of their own; plans and long rules need the width. */
const OWN_RIGHT = /^\/(contact|work-with-us|pricing|privacy|terms|exams\/(?!join$)[^/]+)$/;

/** `path` without the language: "/exams/practice". */
export function placeOf(path: string): Place | null {
  const p = path.replace(/\/$/, "") || "/";
  const area = RULES.find(([re]) => re.test(p))?.[1];
  return area ? { area, ownRight: OWN_RIGHT.test(p) } : null;
}
