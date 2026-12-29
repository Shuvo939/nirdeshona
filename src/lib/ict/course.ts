import "server-only";

import { kitCompleteLesson, kitCourse, kitTouchLesson } from "@/lib/course-kit/access";

import { ICT } from "./kit";

/* The HSC ICT course row. Who may open what is asked of the kit, as for every course (lib/course-kit/access.ts). */
export { kitEnrolment as ictEnrolment, kitTier as ictTier, publicCourse, type KitCourse as IctCourse } from "@/lib/course-kit/access";

export const ictCourse = () => kitCourse(ICT);
export const ictCompleteLesson = (userId: string, key: string) => kitCompleteLesson(ICT, userId, key);
export const ictTouchLesson = (userId: string, key: string) => kitTouchLesson(ICT, userId, key);
