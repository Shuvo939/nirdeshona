import "server-only";

import { kitCompleteLesson, kitCourse, kitTouchLesson } from "@/lib/course-kit/access";

import { kitContent } from "@/lib/course-kit/all";

/* The HSC ICT course row. Who may open what is asked of the kit, as for every course (lib/course-kit/access.ts). */
export { kitEnrolment as ictEnrolment, kitTier as ictTier, publicCourse, type KitCourse as IctCourse } from "@/lib/course-kit/access";

const ict = () => kitContent("ict", true);
export const ictCourse = async () => kitCourse(await ict());
export const ictCompleteLesson = (userId: string, key: string) => ict().then((c) => kitCompleteLesson(c, userId, key));
export const ictTouchLesson = (userId: string, key: string) => ict().then((c) => kitTouchLesson(c, userId, key));
