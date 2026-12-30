-- Without enrolling only a course's demo lessons open now (docs/DESKTOP_UI.md, part F). Everyone who has already studied a
-- course is in it: from their progress, passed challenges, saved projects, and lessons finished in ordinary courses.
INSERT INTO "enrollments" ("user_id", "course_id", "enrolled_at")
SELECT x."user_id", c."id", min(x."at")
FROM (
  SELECT "user_id", 'ict' AS "kit", "updated_at" AS "at" FROM "ict_progress"
  UNION ALL SELECT "user_id", 'ict', "passed_at" FROM "ict_challenge_passes"
  UNION ALL SELECT "user_id", 'ict', "created_at" FROM "ict_projects"
  UNION ALL SELECT "user_id", "course", "updated_at" FROM "kit_progress"
  UNION ALL SELECT "user_id", "course", "passed_at" FROM "kit_passes"
) x
JOIN "courses" c ON c."builtin" = x."kit"
GROUP BY x."user_id", c."id"
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "enrollments" ("user_id", "course_id")
SELECT DISTINCT p."user_id", p."course_id" FROM "lesson_progress" p
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Bought or given, whatever way: in the course.
INSERT INTO "enrollments" ("user_id", "course_id")
SELECT g."user_id", g."course_id" FROM "course_grants" g
ON CONFLICT DO NOTHING;
