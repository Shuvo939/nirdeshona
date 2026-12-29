import "server-only";

import { kitCompleteLesson, kitCourse, kitToolLocked, kitTouchLesson } from "@/lib/course-kit/access";
import type { ProTool } from "@/lib/courses/access";

import { ICT } from "./kit";

/* The HSC ICT course row and who may open what in it: the kit's rules (lib/course-kit/access.ts) for this course. */
export { kitEnrolment as ictEnrolment, kitLessonOpen as ictLessonOpen, kitTier as ictTier, kitToolOpen as ictToolOpen, publicCourse, type KitCourse as IctCourse } from "@/lib/course-kit/access";

export const ictCourse = () => kitCourse(ICT);
export const ictCompleteLesson = (userId: string, key: string) => kitCompleteLesson(ICT, userId, key);
export const ictToolLocked = (userId: string, tool: ProTool) => kitToolLocked(ICT, userId, tool);
export const ictTouchLesson = (userId: string, key: string) => kitTouchLesson(ICT, userId, key);
