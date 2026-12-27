-- Pro plans had no row for two features added after 0031_pricing.sql, so Pro members got the free limits (10 and 4 a month).
-- A limit an admin has already set is kept.
INSERT INTO "plan_features" ("plan_id", "feature", "limit")
SELECT p.id, f.feature, f.lim FROM "plans" p
CROSS JOIN (VALUES ('ai.quizmaker', 60), ('ai.coach', 20)) AS f(feature, lim)
WHERE p.slug LIKE 'pro-%'
ON CONFLICT DO NOTHING;
