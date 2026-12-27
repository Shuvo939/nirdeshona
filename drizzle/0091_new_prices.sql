-- New Pro prices. A price an admin has changed since 0031_pricing.sql is kept.
UPDATE "plans" SET "price_bdt" = 429, "compare_bdt" = 447, "updated_at" = now() WHERE "slug" = 'pro-3m' AND "price_bdt" = 399;--> statement-breakpoint
UPDATE "plans" SET "price_bdt" = 819, "compare_bdt" = 894, "updated_at" = now() WHERE "slug" = 'pro-6m' AND "price_bdt" = 699;--> statement-breakpoint
UPDATE "plans" SET "price_bdt" = 1499, "compare_bdt" = 1788, "updated_at" = now(),
  "description_bn" = replace("description_bn", 'মাসে ৮৪ টাকারও কম', 'মাসে ১২৫ টাকারও কম'),
  "description_en" = replace("description_en", 'under ৳84 a month', 'under ৳125 a month')
WHERE "slug" = 'pro-1y' AND "price_bdt" = 999;--> statement-breakpoint
-- No plan runs longer than a year. The rows stay: anyone who has one keeps it as it is.
UPDATE "plans" SET "active" = false, "updated_at" = now() WHERE "slug" IN ('pro-2y', 'pro-4y');
