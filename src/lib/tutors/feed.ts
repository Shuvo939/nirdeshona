import "server-only";

import { listTutors, type TutorCard } from "@/lib/tutors";
import { listTuition, tuitionFitFor, type TuitionCard } from "@/lib/tutors/tuition";

export type TutorFeedItem = { kind: "tuition"; p: TuitionCard & { fit?: number } } | { kind: "tutor"; t: TutorCard };

/**
 * The community's Tutors tab: tuition posts and tutors in one personalised stream. A tutor sees mostly
 * tuition that fits their profile (two posts for each tutor card); everyone else sees mostly tutors near
 * them and for their class (two tutors for each post), then the rest.
 */
export async function tutorFeed(userId: string | null) {
  const fit = userId ? await tuitionFitFor(userId).catch(() => null) : null;
  const isTutor = !!fit?.exceptAuthor && (fit.subjects.length > 0 || fit.online);
  const [tuition, near, all] = await Promise.all([
    listTuition({ sort: fit ? "forYou" : "new", fit, limit: 24 }).catch(() => ({ rows: [], total: 0 })),
    fit?.district ? listTutors({ district: fit.district, level: fit.levels[0] ?? null, limit: 12 }).catch(() => ({ rows: [], total: 0 })) : Promise.resolve({ rows: [] as TutorCard[], total: 0 }),
    listTutors({ limit: 24 }).catch(() => ({ rows: [], total: 0 })),
  ]);
  const tutors = [...near.rows, ...all.rows.filter((t) => !near.rows.some((n) => n.code === t.code) && t.userId !== userId)];
  const posts = tuition.rows;
  const out: TutorFeedItem[] = [];
  const [a, b] = isTutor ? [2, 1] : [1, 2];
  let i = 0;
  let j = 0;
  while (i < posts.length || j < tutors.length) {
    for (let k = 0; k < a && i < posts.length; k++) out.push({ kind: "tuition", p: posts[i++] });
    for (let k = 0; k < b && j < tutors.length; k++) out.push({ kind: "tutor", t: tutors[j++] });
  }
  return { items: out, isTutor, personal: !!fit };
}
