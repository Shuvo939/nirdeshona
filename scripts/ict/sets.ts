import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { partsPaper } from "../../src/lib/course-kit/parts-set";
import { parseCqFile } from "../../src/lib/ict/cq-source";
import { BOARD_NO, boardSlugOf } from "../../src/lib/ict/exam-papers";
import { CHAPTERS, cqItem, cqSet, ownId, type IctSet } from "../../src/lib/ict/content/exam-source";
import type { Source } from "../courses/sources";

const DIR = resolve(import.meta.dirname, "../../content/ict");
const read = (f: string) => parseCqFile(readFileSync(`${DIR}/${f}`, "utf8"));

/** The practice items of HSC ICT: our own creative questions of each chapter, then the boards' real ones. */
export function ictItems(): Source["items"] {
  const boards = readdirSync(`${DIR}/board-cq`).sort().flatMap((f) => read(`board-cq/${f}`).items);
  return CHAPTERS.map((ch) => {
    const own = read(`cq/ch${ch}.txt`).items.map((q, i) => cqSet(q, ownId(i + 1), q.level ?? 2));
    const real = boards.filter((q) => q.chapter === ch).map((q) => cqSet(q, boardSlugOf(q.board!.name as keyof typeof BOARD_NO, ch, q.n).split("-")[1], 3));
    return { ...cqItem(ch), sets: [...own, ...real].map(({ source, ...s }: IctSet) => ({ ...s, paper: partsPaper(source), answers: source })) };
  });
}
