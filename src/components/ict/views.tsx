import type { KitViews } from "@/lib/course-kit/sets";
import { kitContent } from "@/lib/course-kit/all";
import { getDict } from "@/lib/i18n/dict";

import { ChallengeRunner } from "./challenge-runner";

/** HSC ICT's own Pro parts, for the kit (components/course-kit/parts.tsx). */
export const ICT_VIEWS: KitViews = {
  challenge: async (key, locale) => {
    const course = await kitContent("ict");
    const at = course.challenges.findIndex((c) => c.key === key);
    if (at < 0) return null;
    const c = await course.challenge(key);
    const rest = [...course.challenges.slice(at + 1), ...course.challenges.slice(0, at)].filter((x) => x.chapter === c.chapter && x.lang === c.lang).map(({ key, title }) => ({ key, title }));
    return <ChallengeRunner key={key} c={c} L={getDict(locale).ict} locale={locale} rest={rest} />;
  },
};
