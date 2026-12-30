import type { KitViews } from "@/lib/course-kit/sets";
import { kitContent } from "@/lib/course-kit/all";
import { getDict } from "@/lib/i18n/dict";

import { ChallengeRunner } from "./challenge-runner";

/** HSC ICT's own Pro parts, for the kit (components/course-kit/parts.tsx). */
export const ICT_VIEWS: KitViews = {
  challenge: async (key, locale) => {
    const course = await kitContent("ict");
    return course.challenges.some((c) => c.key === key) ? <ChallengeRunner c={await course.challenge(key)} L={getDict(locale).ict} locale={locale} /> : null;
  },
};
