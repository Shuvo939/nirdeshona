ALTER TABLE "plans" ADD COLUMN "interval_count" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "compare_bdt" integer;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
INSERT INTO "plans" ("slug", "name_bn", "name_en", "description_bn", "description_en", "price_bdt", "compare_bdt", "interval", "interval_count", "trial_days", "featured", "sort") VALUES
  ('pro-1m', 'মাসিক', 'Monthly', 'এক মাসের জন্য সবকিছু — যেকোনো সময় থামান।', 'Everything for one month — stop any time.', 149, NULL, 'month', 1, 14, false, 10),
  ('pro-3m', 'ত্রৈমাসিক', 'Quarterly', 'তিন মাসের প্রস্তুতি — পরীক্ষার আগের সময়টার জন্য।', 'Three months — made for the run-up to an exam.', 399, 447, 'month', 3, 14, false, 20),
  ('pro-6m', 'ষাণ্মাসিক', 'Half-yearly', 'ছয় মাসের নিশ্চিন্ত প্রস্তুতি।', 'Six months of steady preparation.', 699, 894, 'month', 6, 14, false, 30),
  ('pro-1y', 'বার্ষিক', 'Yearly', 'সবচেয়ে জনপ্রিয় — মাসে ৮৪ টাকারও কম।', 'Most popular — under ৳84 a month.', 999, 1788, 'year', 1, 14, true, 40),
  ('pro-2y', '২ বছর', '2 years', 'দুই বছর — লম্বা প্রস্তুতির জন্য।', 'Two years, for the long road.', 1699, 3576, 'year', 2, 14, false, 50),
  ('pro-4y', '৪ বছর', '4 years', 'চার বছর — বছরে ৬২৫ টাকা।', 'Four years — ৳625 a year.', 2499, 7152, 'year', 4, 14, false, 60)
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
INSERT INTO "plan_features" ("plan_id", "feature", "limit")
SELECT p.id, f.feature, f.lim FROM "plans" p
CROSS JOIN (VALUES ('exam.custom', NULL::int), ('ai.tutor', 50), ('ai.pdf', 30), ('ai.summary', 100), ('ai.questions', 500), ('ai.writing', 60)) AS f(feature, lim)
WHERE p.slug LIKE 'pro-%'
ON CONFLICT DO NOTHING;
