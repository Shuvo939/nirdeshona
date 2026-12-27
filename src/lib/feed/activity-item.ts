import type { Activity } from "./activity-rules";

/** Something that tells two activity cards apart: the same exam or question is never shown twice in one feed. */
export function activityId(a: Activity): string {
  if (a.kind === "question") return `x:question:${a.q.id}`;
  if (a.kind === "exam" || a.kind === "live") return `x:${a.kind}:${a.exam.slug}`;
  if (a.kind === "course") return `x:course:${a.course.slug}`;
  return `x:${a.kind}`;
}

/** An activity as an item of the feed's list: the fields every item has, empty, and the activity itself. */
export function activityItem(a: Activity) {
  return {
    id: activityId(a),
    slug: "",
    title: "",
    excerpt: null,
    coverKey: null,
    readingMinutes: 0,
    publishedAt: null,
    locale: "bn",
    views: 0,
    sectionSlug: "",
    categorySlug: null,
    categoryName: null,
    author: null,
    reactions: 0,
    comments: 0,
    activity: a,
  };
}
