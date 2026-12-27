/* How saved questions are filtered and grouped. Pure, for the page and the tests. */

export type SavedItem = {
  id: string;
  type: string;
  /** The question's own language: its option letters (A, B or ক, খ) follow it, not the page. */
  language: string | null;
  stem: string;
  parent: string | null;
  explanation: string | null;
  savedAt: string;
  options: { text: string; correct: boolean }[] | null;
  answer: string | null;
  note: string | null;
  folderId: string | null;
  difficulty: string;
  subjectId: string | null;
  subject: string | null;
  chapterId: string | null;
  chapter: string | null;
  wrong: boolean;
  /** Answered again after it was saved. */
  again: boolean;
  mastered: boolean;
};

export const SAVED_FILTERS = ["all", "wrong", "never", "mastered", "notes"] as const;
export type SavedFilter = (typeof SAVED_FILTERS)[number];

export const passes = (i: SavedItem, f: SavedFilter) => (f === "wrong" ? i.wrong && !i.mastered : f === "never" ? !i.again : f === "mastered" ? i.mastered : f === "notes" ? !!i.note : true);

export type SavedQuery = { text: string; filter: SavedFilter; subject: string; /** "" every one, "none" those in no collection. */ folder: string };

export function find(items: SavedItem[], q: SavedQuery): SavedItem[] {
  const words = q.text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((i) => {
    if (q.subject && i.subjectId !== q.subject) return false;
    if (q.folder && (q.folder === "none" ? i.folderId : i.folderId !== q.folder)) return false;
    if (!passes(i, q.filter)) return false;
    if (!words.length) return true;
    const hay = [i.stem, i.parent, i.explanation, i.note, i.subject, i.chapter, ...(i.options?.map((o) => o.text) ?? [])].filter(Boolean).join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export type SavedGroup = { key: string; subject: string | null; chapters: { key: string; chapter: string | null; items: SavedItem[] }[]; n: number };

/** By subject, then chapter: the fullest subject first, what has no name last. */
export function grouped(items: SavedItem[]): SavedGroup[] {
  const m = new Map<string, SavedGroup>();
  for (const i of items) {
    const g = m.get(i.subjectId ?? "") ?? { key: i.subjectId ?? "", subject: i.subject, chapters: [], n: 0 };
    const c = g.chapters.find((x) => x.key === (i.chapterId ?? ""));
    if (c) c.items.push(i);
    else g.chapters.push({ key: i.chapterId ?? "", chapter: i.chapter, items: [i] });
    g.n++;
    m.set(g.key, g);
  }
  const list = [...m.values()].sort((a, b) => Number(!a.key) - Number(!b.key) || b.n - a.n);
  for (const g of list) g.chapters.sort((a, b) => Number(!a.key) - Number(!b.key) || (a.chapter ?? "").localeCompare(b.chapter ?? "", "bn", { numeric: true }));
  return list;
}

/** The right answer in one text, for a card or the answer list of a printout. */
export const answerText = (i: SavedItem, tf: { true: string; false: string }) =>
  i.options?.length
    ? i.options
        .filter((o) => o.correct)
        .map((o) => (i.type === "true_false" ? (o.text === "true" ? tf.true : o.text === "false" ? tf.false : o.text) : o.text))
        .join(", ")
    : (i.answer ?? "");
