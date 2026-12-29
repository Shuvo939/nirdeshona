import type { KitViews } from "@/lib/course-kit/sets";
import { getDict } from "@/lib/i18n/dict";
import { challengeByKey } from "@/lib/ict/challenges";

import { ChallengeRunner } from "./challenge-runner";

/** HSC ICT's own Pro parts, for the kit (components/course-kit/parts.tsx). */
export const ICT_VIEWS: KitViews = {
  challenge: (key, locale) => {
    const c = challengeByKey(key);
    return c ? <ChallengeRunner c={c} L={getDict(locale).ict} locale={locale} /> : null;
  },
};
