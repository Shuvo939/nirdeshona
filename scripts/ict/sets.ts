import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { mcqPaper, type McqSource } from "../../src/lib/course-kit/mcq-set";
import { partsPaper } from "../../src/lib/course-kit/parts-set";
import type { SetUse } from "../../src/lib/course-kit/sets";
import { parseCqFile } from "../../src/lib/ict/cq-source";
import { BOARD_NO, boardSlugOf, MODEL_COUNT, paperMcqSlug } from "../../src/lib/ict/exam-papers";
import { parseMcqFile } from "../../src/lib/ict/mcq-source";
import { CHAPTERS, cqItem, cqSet, keptCqs, mcqItem, ownId, PAPER_MCQ, PRACTICAL, practicalSet, type IctSet } from "../../src/lib/ict/content/exam-source";
import type { Source } from "../courses/sources";

const DIR = resolve(import.meta.dirname, "../../content/ict");
const read = (f: string) => parseCqFile(readFileSync(`${DIR}/${f}`, "utf8"));

const digits = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
const ready = ({ source, ...s }: IctSet) => ({ ...s, paper: partsPaper(source), answers: source });
const mcqs = (file: string) => parseMcqFile(readFileSync(`${DIR}/mcq/${file}.txt`, "utf8"), Number(/\d/.exec(file)?.[0] ?? 0));
function mcqSet(tasks: McqSource["tasks"], slug: string, module: number, n: number, use: SetUse) {
  const answers: McqSource = { id: slug, title: `বহুনির্বাচনি ${digits(n)}`, level: 2, tasks };
  return { slug, key: `set${module}/${slug}`, title: answers.title, level: answers.level, use, paper: mcqPaper(answers), answers };
}

/**
 * What the exam centre of HSC ICT asks. Practice: our own creative questions of each chapter, then the boards' real ones. Kept for the model
 * tests and the chapters' checks, in no list: their creative questions, MCQ papers and practicals.
 */
export function ictItems(): Source["items"] {
  const boards = readdirSync(`${DIR}/board-cq`).sort().flatMap((f) => read(`board-cq/${f}`).items);
  const kept = keptCqs(Array.from({ length: MODEL_COUNT }, (_, i) => read(`cq-models/m${i + 1}.txt`).items), read("cq-models/check.txt").items);
  const written = CHAPTERS.map((ch) => {
    const own = read(`cq/ch${ch}.txt`).items.map((q, i) => cqSet(q, ownId(i + 1), q.level ?? 2));
    const real = boards.filter((q) => q.chapter === ch).map((q) => cqSet(q, boardSlugOf(q.board!.name as keyof typeof BOARD_NO, ch, q.n).split("-")[1], 3));
    return { ...cqItem(ch), sets: [...own, ...real, ...kept.filter((s) => s.slug.startsWith(`cq${ch}-`))].map(ready) };
  });
  return [
    ...written,
    ...CHAPTERS.map((ch) => ({ ...mcqItem(ch), sets: mcqs(`ch${ch}`).map((t, i) => mcqSet(t, `mcq${ch}-${ownId(i + 1)}`, ch, i + 1, "check")) })),
    { ...PAPER_MCQ, sets: mcqs("models").map((t, i) => mcqSet(t, paperMcqSlug(i + 1), 1, i + 1, "model")) },
    { ...PRACTICAL, sets: read("practical.txt").items.map((q) => ready(practicalSet(q))) },
  ];
}
