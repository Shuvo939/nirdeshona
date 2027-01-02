/*
 * Every entrance of every course of the kit, and who may come in. Shut unless said otherwise: a page, API or server action
 * that isn't named here fails the tests (doors.test.ts), and an API that names itself "gate" but answers without asking the
 * gate answers 500 (lib/course-kit/api.ts). New courses use the same rows; a course's page of a new kind needs one.
 *
 *   "all"   the same for everybody, or only the learner's own things: nothing Pro is in it, ever
 *   "gate"  has something only enrolled or Pro learners may have: asks lib/course-kit/access.ts, and what is shut isn't in the HTML or RSC either
 */
export type Door = "all" | "gate";

/** Pages, by their place under the course's address. */
export const PAGE_DOORS: Record<string, Door> = {
  "": "all", // the course home: names of units and labs
  "[chapter]": "gate", // written questions with their answers
  "[chapter]/[lesson]": "gate",
  "[chapter]/test": "gate", // questions from the unit's lessons
  "[chapter]/notes": "all", // the page is names only; its lines come from "terms GET", where Pro lessons are left out
  book: "all", // names of the book's units
  challenges: "all", // names and one line each; a round of short questions is asked for (sprint POST)
  "challenges/[key]": "gate",
  code: "gate",
  "code/[id]": "gate",
  "code/shared/[id]": "all", // one learner's own code, opened by its link; nothing of the course is in it
  lab: "all", // names of the labs
  "lab/[lab]": "gate",
  plan: "all", // names, minutes and marks; the learner's own results are added in the browser
  progress: "all", // the learner's own
  studio: "all", // tasks and the learner's own texts
  tests: "gate",
  "tests/[set]": "gate",
  "tests/own": "all", // names of the questions and their marks; starting is what is asked about (papers POST)
  "tests/hall": "all", // the learner's own paper; starting one is what is asked about (papers POST)
  "tests/[attemptId]": "all", // the learner's own paper; starting one is what is asked about (test POST)
};

/** APIs: /api/course/<kit>/… and HSC ICT's own older addresses (/api/ict/…), by the part after the course. */
export const API_DOORS = {
  "find GET": "all", // names and headings of lessons
  "me GET": "all", // the learner's own, and which parts are Pro
  "prefs POST": "all", // the learner's own settings
  "progress POST": "gate",
  "sets POST": "gate",
  "sprint POST": "gate",
  "papers GET": "all", // the learner's own results
  "papers POST": "gate",
  "papers/[id] GET": "all", // a paper they were let into when it began
  "papers/[id] PATCH": "all",
  "papers/[id] POST": "all",
  "papers/[id] DELETE": "all", // their own, while it is being written
  "terms GET": "gate",
  "test POST": "gate",
  "challenge POST": "gate",
  "projects GET": "all", // the learner's own projects stay theirs when Pro ends
  "projects POST": "gate",
  "projects/[id] GET": "all",
  "projects/[id] PATCH": "gate",
  "projects/[id] DELETE": "all",
  "projects/[id]/share GET": "all", // the owner's: is there a link
  "projects/[id]/share POST": "gate",
  "projects/[id]/share DELETE": "all", // ending a link is always possible
} as const satisfies Record<string, Door>;
export type ApiDoor = keyof typeof API_DOORS;

/** Server actions made for the course pages, by file and name. */
export const ACTION_DOORS: Record<string, Door> = {
  "course-part.tsx loadProPart": "gate",
  "shared-code.ts closeSharedCode": "all", // staff only (actionUser), closes a link and hands out nothing
};
