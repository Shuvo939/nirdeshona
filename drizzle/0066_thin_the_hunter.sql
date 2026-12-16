ALTER TYPE "public"."ad_kind" ADD VALUE 'video';--> statement-breakpoint
ALTER TYPE "public"."ad_kind" ADD VALUE 'rich';--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD COLUMN "report_token" text;--> statement-breakpoint
ALTER TABLE "ad_stats" ADD COLUMN "mobile" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ad_stats" ADD COLUMN "desktop" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ad_stats" ADD COLUMN "members" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ad_stats" ADD COLUMN "guests" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ad_stats" ADD COLUMN "video_starts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ad_stats" ADD COLUMN "video_completes" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD CONSTRAINT "ad_campaigns_reportToken_unique" UNIQUE("report_token");