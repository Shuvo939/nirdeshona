import type { ThreadCardLabels } from "@/components/feed/thread-card";
import type { Dict } from "@/lib/i18n/dict";

/** The feed's thread-card labels from the dictionary (server side; the card is a client component). */
export function threadCardLabels(t: Dict): ThreadCardLabels {
  const F = t.feed;
  return { like: F.like, comments: F.comments, answers: F.answers, answer: F.answer, question: F.question, solved: F.solved, anonymous: F.anonymous, seeMore: F.seeMore, likeOwn: F.likeOwn, tutor: F.tutor, failed: t.qa.failed };
}
