import "server-only";

import { KITS } from "@/lib/course-kit/kit";
import { bankOf, papersOf, type Paper, type SubjectBank } from "@/lib/course-kit/question-bank";
import { memo } from "@/lib/memo";

/* The question bank's HSC ICT subject and its ready papers, for starting tests (/api/ict/test) and the admin. Pages read lib/course-kit/tests-file.ts. */
export const ictBank = (): Promise<SubjectBank | null> => memo("ict:bank", 10 * 60_000, () => bankOf(KITS.ict)).catch(() => null);
export const ictPapers = (): Promise<Paper[]> => memo("ict:papers", 10 * 60_000, () => papersOf(KITS.ict)).catch(() => []);
