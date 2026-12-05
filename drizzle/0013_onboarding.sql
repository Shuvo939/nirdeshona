CREATE TABLE "account_deletions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reason" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "account_type" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "group_slug" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "interests" text[];--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "guardian_email" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "onboarded_at" timestamp with time zone;