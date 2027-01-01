-- HSC English 1st Paper was created as a hidden draft. Every lesson, set and model test is there now, so it is published like
-- the 2nd Paper: free, for everyone who enrols (docs/EXAMS.md 3.3). Only while nobody has published it already.
UPDATE "courses" SET "status" = 'published', "published_at" = now(), "updated_at" = now() WHERE "builtin" = 'eng1' AND "status" = 'draft' AND "published_at" IS NULL;
