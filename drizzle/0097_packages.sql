CREATE TABLE "packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"audience" text DEFAULT 'all' NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text NOT NULL,
	"text_bn" text,
	"text_en" text,
	"course_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"access_days" integer,
	"access_until" timestamp with time zone,
	"pro_days" integer DEFAULT 0 NOT NULL,
	"credits" integer DEFAULT 0 NOT NULL,
	"price_bdt" integer,
	"featured" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT false NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "packages_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "access_days" integer;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "access_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "purchases" ADD COLUMN "courses_at" timestamp with time zone;--> statement-breakpoint
-- Pro no longer promises "everything": courses are bought on their own or in a package.
UPDATE "plans" SET "description_bn" = 'এক মাসের প্রো — যেকোনো সময় থামান।', "description_en" = 'One month of Pro — stop any time.' WHERE "slug" = 'pro-1m' AND "description_en" LIKE 'Everything for one month%';
