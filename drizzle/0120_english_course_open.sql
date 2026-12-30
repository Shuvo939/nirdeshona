-- HSC English 2nd Paper was created as a hidden draft. It is published, so the course page lists it under HSC like every
-- other course (docs/DESKTOP_UI.md). Only while nobody has published it already.
UPDATE "courses" SET "status" = 'published', "published_at" = now(), "updated_at" = now() WHERE "builtin" = 'eng2' AND "status" = 'draft' AND "published_at" IS NULL;
