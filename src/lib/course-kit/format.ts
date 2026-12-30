import type { Bank, LessonText, SheetPieces, SlimChallenge, Unit } from "./content";
import type { CourseEntry } from "./search";
import type { SetItem, SetPaper, SetRow } from "./sets";
import type { Question } from "@/lib/ict/questions";
import type { BoardQ, Challenge } from "@/lib/ict/types";

/*
 * The shape of a course's files, for whoever writes them (scripts/courses) and whoever reads them (./file-course.ts).
 *
 *   <kit>/now.v1.json                     which index is live, and the one before it (one step back)
 *   <kit>/index/all.<hash>.json           units, lessons, sets: names, numbers and the hash of every file below
 *   <kit>/lesson/<key>.<hash>.json        a lesson's text
 *   <kit>/checks/<key>.<hash>.json        its knowledge check, with the answers
 *   <kit>/board/<key>.<hash>.json         the real board questions of a lesson, with the answers
 *   <kit>/challenge/<key>.<hash>.json     a challenge with its tests, hints and answer
 *   <kit>/bank/<unit>.<hash>.json         written questions with answers
 *   <kit>/set/<slug>.<hash>.json          a practice set as it is printed
 *   <kit>/answers/<slug>.<hash>.json      the same set with its answers: read only to mark it
 *   <kit>/search/all.<hash>.json, sheet/all.<hash>.json
 *   <kit>/facts.v1.json                   who may open what (./facts.ts): from the database, not from the texts
 *   <kit>/tests.v1.json                   what the question bank has for the course (./tests-file.ts): also from the database
 *
 * A file with a hash in its name never changes. When the shape changes so that older code could misread it, raise FORMAT: the
 * pointer then has another name, and during a deploy the old and the new Worker each read their own.
 */
export const FORMAT = 1;

type Hash = string;
export type IndexLesson = Unit["lessons"][number] & { text: Hash; q: Hash; past?: Hash };
export type Index = {
  units: (Omit<Unit, "lessons"> & { lessons: IndexLesson[]; bank?: Hash })[];
  items: (SetItem & { rows: (SetRow & { paper: Hash; answers: Hash })[] })[];
  challenges?: (SlimChallenge & { file: Hash })[];
  search: Hash;
  sheet: Hash;
};
export type Files = { index: Index; lesson: LessonText; checks: Question[]; board: BoardQ[]; challenge: Challenge; bank: Bank; set: SetPaper; answers: unknown; search: CourseEntry[]; sheet: SheetPieces };
export type FileKind = keyof Files;

/** `held`: an index someone stepped back from; a deploy does not put it live again. */
export type Pointer = { v: number; index: Hash; prev: Hash | null; held?: Hash };
export const pointerName = (kit: string) => `${kit}/now.v${FORMAT}.json`;
export const fileName = (kit: string, kind: FileKind, id: string, hash: Hash) => `${kit}/${kind}/${id.replace("/", "-")}.${hash}.json`;
export const wrap = (kind: FileKind, id: string, data: unknown) => JSON.stringify({ v: FORMAT, kind, id, data });

/** Opens a file; anything but exactly what was asked for is an error, never shown. */
export function unwrap<K extends FileKind>(name: string, text: string | null, kind: K, id: string): Files[K] {
  if (text === null) throw new Error(`course file ${name} is missing`);
  const f = JSON.parse(text) as { v?: number; kind?: string; id?: string; data?: unknown };
  if (f.v !== FORMAT || f.kind !== kind || f.id !== id || f.data === undefined) throw new Error(`course file ${name}: format ${f.v} ${f.kind} ${f.id}, expected ${FORMAT} ${kind} ${id}`);
  return f.data as Files[K];
}
