ALTER TABLE "categories" ADD COLUMN "expert_review" text;--> statement-breakpoint
-- All writing moves into the blog: each old knowledge section becomes a top-level blog category,
-- its categories become sub-categories under it (a slug the blog already uses gets the section's
-- name in front), its posts move with them, and the section is switched off (its old URLs redirect).
INSERT INTO "categories" ("section_id", "slug", "name_bn", "name_en", "description_bn", "description_en", "sort", "expert_review")
SELECT b."id", s."slug", s."name_bn", s."name_en", s."tagline_bn", s."tagline_en", s."sort" - 10, CASE WHEN s."slug" IN ('legal', 'health') THEN s."slug" END
FROM "sections" s CROSS JOIN "sections" b
WHERE b."slug" = 'blog' AND s."slug" IN ('education', 'perspective', 'legal', 'health')
ON CONFLICT ("section_id", "slug") DO NOTHING;--> statement-breakpoint
UPDATE "categories" c SET
  "section_id" = b."id",
  "parent_id" = top."id",
  "slug" = CASE WHEN EXISTS (SELECT 1 FROM "categories" x WHERE x."section_id" = b."id" AND x."slug" = c."slug") THEN s."slug" || '-' || c."slug" ELSE c."slug" END,
  "expert_review" = top."expert_review"
FROM "sections" s, "sections" b, "categories" top
WHERE c."section_id" = s."id" AND s."slug" IN ('education', 'perspective', 'legal', 'health')
  AND b."slug" = 'blog' AND top."section_id" = b."id" AND top."slug" = s."slug" AND top."parent_id" IS NULL;--> statement-breakpoint
UPDATE "articles" a SET "section_id" = b."id"
FROM "sections" s, "sections" b
WHERE a."section_id" = s."id" AND s."slug" IN ('education', 'perspective', 'legal', 'health') AND b."slug" = 'blog';--> statement-breakpoint
UPDATE "sections" SET "is_active" = false WHERE "slug" IN ('education', 'perspective', 'legal', 'health');
