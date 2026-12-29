import "server-only";

import { kitCompleteLesson, kitCourse, kitLessonFor, kitToolFor, kitTouchLesson } from "@/lib/course-kit/access";
import type { ProTool } from "@/lib/courses/access";

import { ICT } from "./kit";

/* The HSC ICT course row and who may open what in it: the kit's rules (lib/course-kit/access.ts) for this course. */
export { kitEnrolment as ictEnrolment, kitTier as ictTier, publicCourse, type KitCourse as IctCourse } from "@/lib/course-kit/access";

export const ictCourse = () => kitCourse(ICT);
export const ictCompleteLesson = (userId: string, key: string) => kitCompleteLesson(ICT, userId, key);
export const ictLessonFor = (userId: string | null | undefined, key: string) => kitLessonFor(ICT, userId, key);
export const ictToolFor = (userId: string | null | undefined, tool: ProTool) => kitToolFor(ICT, userId, tool);
export const ictTouchLesson = (userId: string, key: string) => kitTouchLesson(ICT, userId, key);
