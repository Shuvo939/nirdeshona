import type { KitContent } from "./content";
import type { KitId } from "./kit";

/**
 * A course's content by its id (for the server only). As it is live this moment, for pages; `ofApi`: up to a minute old, for
 * answers that are not kept (./file-course.ts). Throws when the course's files can't be read.
 */
export async function kitContent(id: KitId, ofApi = false): Promise<KitContent> {
  return COURSES[id](ofApi);
}

/** Where each course's texts come from. A new course is one more line, with its settings (KitDef) and its rules for marking sets. */
const COURSES: Record<KitId, (ofApi: boolean) => Promise<KitContent>> = {
  ict: async (ofApi) => {
    const [{ fileCourse }, { ICT, markIct }] = await Promise.all([import("./file-course"), import("@/lib/ict/kit")]);
    return fileCourse(ICT, markIct, ofApi);
  },
  eng2: async (ofApi) => {
    const [{ fileCourse }, { ENG2, markEng2 }] = await Promise.all([import("./file-course"), import("@/lib/eng2/kit")]);
    return fileCourse(ENG2, markEng2, ofApi);
  },
  eng1: async (ofApi) => {
    const [{ fileCourse }, { ENG1, markEng1 }] = await Promise.all([import("./file-course"), import("@/lib/eng1/kit")]);
    return fileCourse(ENG1, markEng1, ofApi);
  },
};
