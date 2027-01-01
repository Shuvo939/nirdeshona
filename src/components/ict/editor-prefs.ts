/** How the learner likes every code editor of the site; kept on this device. */
export type EditorPrefs = { size: number; wrap: boolean; dark: boolean; input: boolean };
const KEY = "nd.code.prefs";
export const DEFAULT_PREFS: EditorPrefs = { size: 14, wrap: true, dark: true, input: true };

export function readPrefs(): EditorPrefs {
  try {
    return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<EditorPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}
export function writePrefs(p: EditorPrefs): EditorPrefs {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
  return p;
}
