/**
 * Every column that can point at a stored file. What the media library calls "unused", the "where is it used" list and
 * the swap of a file all come from here, so a place is named once. A new column that holds a file goes in this list
 * (media-refs.test.ts fails until it does); one that never does goes in NOT_MEDIA.
 *
 * `text`: the key stands somewhere inside (Markdown, JSON or a full address). Keys are random UUIDs, so a match cannot be another file.
 * `title` / `href`: SQL about the row, for the list of places.
 */
export type MediaRef = { label: string; table: string; key?: string[]; text?: string[]; json?: string[]; title: string; href: string };

const user = (col: string) => `coalesce((select u.name from users u where u.id = t.${col}), '')`;

export const MEDIA_REFS: MediaRef[] = [
  { label: "blog post", table: "articles", key: ["cover_key"], text: ["body"], title: "t.title", href: "'/admin/blog/' || t.id || '/edit'" },
  { label: "document", table: "documents", key: ["file_key"], title: "t.title_en", href: "'/admin/documents/' || t.id" },
  { label: "course", table: "courses", key: ["cover_key"], text: ["description"], title: "t.title", href: "'/admin/courses/' || t.id" },
  { label: "lesson", table: "course_lessons", key: ["file_key", "video_url"], text: ["body"], json: ["resources"], title: "t.title", href: "'/admin/courses/' || t.course_id || '/lessons/' || t.id" },
  { label: "avatar", table: "users", text: ["image"], title: "t.name", href: "'/admin/users/' || t.id" },
  { label: "profile picture or cover", table: "profiles", key: ["avatar_key", "cover_key"], title: user("user_id"), href: "'/admin/users/' || t.user_id" },
  { label: "group", table: "forum_groups", key: ["cover_key", "avatar_key"], text: ["cover"], title: "t.name_en", href: "'/admin/community'" },
  { label: "community post", table: "forum_threads", text: ["body"], title: "left(t.body, 80)", href: "'/admin/community'" },
  { label: "community answer", table: "forum_answers", text: ["body"], title: "left(t.body, 80)", href: "'/admin/community'" },
  { label: "question", table: "questions", text: ["stem", "explanation"], json: ["display"], title: "left(regexp_replace(regexp_replace(t.stem, '![[][^]]*[]][(][^)]*[)]', '', 'g'), '[[:space:]]+', ' ', 'g'), 80)", href: "'/admin/questions/' || t.id" },
  { label: "question option", table: "question_options", text: ["text", "explanation"], title: "left(t.text, 80)", href: "'/admin/questions/' || t.question_id" },
  { label: "question source", table: "question_sources", key: ["file_key"], title: "''", href: "'/admin/questions'" },
  { label: "imported paper", table: "paper_imports", key: ["file_key"], title: "coalesce(t.file_name, '')", href: "'/admin/questions'" },
  { label: "exercise", table: "exercises", text: ["explanation"], json: ["data"], title: "t.title", href: "'/admin/exercises/' || t.id" },
  { label: "help article", table: "help_articles", text: ["body"], title: "t.title", href: "'/admin/help/' || t.id" },
  { label: "notice", table: "notices", key: ["file_key"], text: ["body_bn", "body_en"], title: "t.title_bn", href: "'/admin/notices'" },
  { label: "circular", table: "circulars", key: ["file_key"], text: ["summary"], title: "t.title_bn", href: "'/admin/circulars'" },
  { label: "quote's share picture", table: "quotes", key: ["share_image"], title: "left(t.text, 80)", href: "'/admin/quotes'" },
  { label: "quote author", table: "quote_authors", text: ["photo_url"], title: "coalesce(nullif(t.name_en, ''), t.name_bn)", href: "'/admin/quotes/authors'" },
  { label: "quote font", table: "quote_fonts", key: ["file_key"], title: "t.name_en", href: "'/admin/quotes/fonts'" },
  { label: "ad", table: "ad_campaigns", json: ["creative"], title: "t.name", href: "'/admin/ads'" },
  { label: "tutor document", table: "tutor_profiles", key: ["doc_key"], title: user("user_id"), href: "'/admin/users/' || t.user_id" },
];

/** Columns that sound like a file and are none of the media library's (their files have no `media` row, or it is another kind of key). */
export const NOT_MEDIA = new Set([
  "course_modules.builtin_key", "course_lessons.builtin_key", "credit_grants.period_key", "email_log.idempotency_key", "known_devices.device_key",
  "grading_results.verdict_key", "grading_verdicts.verdict_key", "question_options.match_key", "tool_runs.share_key",
  "user_ai_connections.encrypted_key", // a member's own AI key, locked (lib/ai/own-key)
  "exam_attempts.archive_key", // an old attempt's answers, kept as JSON in the private bucket (lib/exam/archive)
]);
