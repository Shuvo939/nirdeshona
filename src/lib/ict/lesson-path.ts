/*
 * A course row's key → its lesson page, for the browser: course-rows.ts knows the same but brings
 * every chapter's text with it. A lesson that was renamed keeps its old address, which redirects.
 */
export const CHAPTER_SLUGS = ["ict-world-bangladesh", "communication-networking", "number-system-digital-device", "web-design-html", "programming-language", "database-management"] as const;

export function lessonPathOf(rowKey: string | null): string {
  const m = rowKey?.match(/^ch([1-6])\/([a-z0-9-]+)$/);
  return m ? `/ict/${CHAPTER_SLUGS[Number(m[1]) - 1]}/${m[2]}` : "/ict";
}
