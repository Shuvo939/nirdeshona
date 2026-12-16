CREATE TYPE "public"."ad_kind" AS ENUM('image', 'text', 'html', 'adsense', 'gam');--> statement-breakpoint
CREATE TYPE "public"."ad_status" AS ENUM('draft', 'active', 'paused', 'ended');--> statement-breakpoint
CREATE TABLE "ad_campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"advertiser" text,
	"status" "ad_status" DEFAULT 'draft' NOT NULL,
	"kind" "ad_kind" DEFAULT 'image' NOT NULL,
	"slots" text[] DEFAULT '{}' NOT NULL,
	"priority" integer DEFAULT 0 NOT NULL,
	"weight" integer DEFAULT 1 NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"targeting" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"creative" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"cap_per_day" integer DEFAULT 0 NOT NULL,
	"daily_limit" integer DEFAULT 0 NOT NULL,
	"total_limit" integer DEFAULT 0 NOT NULL,
	"impressions" integer DEFAULT 0 NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ad_config" (
	"id" text PRIMARY KEY NOT NULL,
	"value" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ad_stats" (
	"campaign_id" uuid NOT NULL,
	"slot" text NOT NULL,
	"day" date NOT NULL,
	"impressions" integer DEFAULT 0 NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "ad_stats_campaign_id_slot_day_pk" PRIMARY KEY("campaign_id","slot","day")
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "goal" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "target_exam_at" date;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "daily_minutes" integer;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "study_time" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "subject_slugs" text[];--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "prefs" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "ad_campaigns" ADD CONSTRAINT "ad_campaigns_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_config" ADD CONSTRAINT "ad_config_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_stats" ADD CONSTRAINT "ad_stats_campaign_id_ad_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."ad_campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ad_campaigns_status_idx" ON "ad_campaigns" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ad_stats_day_idx" ON "ad_stats" USING btree ("day");