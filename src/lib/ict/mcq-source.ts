import type { McqSource } from "@/lib/course-kit/mcq-set";

/*
 * The text format a paper's MCQ part is written in (content/ict/mcq/*.txt). Pure, so that tests can check it.
 *
 *   # 1                     a paper; "@3" on a line of its own: the questions after it are of chapter 3
 *   % stem                  the next two questions are about it
 *   ? question
 *   + right answer          then three "- wrong" ones; where the right one stands is given out evenly here
 *   i … / ii … / iii …      or three statements,
 *   = i ও iii               and which of them are right: the four choices are always the board's own
 *   ! why
 */
export const STATEMENT_CHOICES = ["i ও ii", "i ও iii", "ii ও iii", "i, ii ও iii"];
/** Places of the right answer, each as often as the others. */
const PLACES = [2, 0, 3, 1, 1, 3, 0, 2, 3, 2, 1, 0, 0, 1, 2, 3];

type Task = McqSource["tasks"][number];
export function parseMcqFile(text: string, chapter = 0): Task[][] {
  const papers: Task[][] = [];
  let unit = chapter;
  let stem: { text: string; left: number } | null = null;
  let plain = 0;
  let now: { q: string; right?: string; wrong: string[]; says: string[]; which?: string } | null = null;
  const bad = (line: string, why: string): never => {
    throw new Error(`${why}: ${line}`);
  };
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    if (!line.trim()) continue;
    const mark = line.match(/^(#|@|%|\?|\+|-|=|!|iii|ii|i) ?(.*)$/);
    if (!mark) bad(line, "Unknown line");
    const [, sign, rest] = mark!;
    if (now && /^[#@%?]$/.test(sign)) bad(line, "The question before has no reason");
    if (sign === "#") {
      papers.push([]);
      plain = papers.length * 5;
      if (stem) bad(line, "A stem with fewer than two questions");
    } else if (sign === "@") unit = Number(rest);
    else if (sign === "%") {
      if (stem) bad(line, "A stem with fewer than two questions");
      stem = { text: rest, left: 2 };
    } else if (sign === "?") now = { q: rest, wrong: [], says: [] };
    else if (!now) bad(line, "No question before it");
    else if (sign === "+") now.right = rest;
    else if (sign === "-") now.wrong.push(rest);
    else if (sign === "=") now.which = rest;
    else if (sign !== "!") now.says.push(rest);
    else {
      const told = now.says.length > 0;
      if (told ? now.says.length !== 3 || !STATEMENT_CHOICES.includes(now.which ?? "") : !now.right || now.wrong.length !== 3 || new Set([now.right, ...now.wrong]).size !== 4) bad(now.q, "Not a whole question");
      const a = told ? STATEMENT_CHOICES.indexOf(now.which!) : PLACES[plain++ % PLACES.length];
      const options = told ? STATEMENT_CHOICES : now.wrong.toSpliced(a, 0, now.right!);
      papers.at(-1)!.push({ q: now.q, options, a, why: rest, unit, ...(told ? { says: now.says } : {}), ...(stem ? { stem: stem.text } : {}) });
      if (stem && --stem.left === 0) stem = null;
      now = null;
    }
  }
  if (now || stem) throw new Error("The file ends in the middle of a question");
  return papers;
}
