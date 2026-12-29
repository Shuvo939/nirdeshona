CREATE TABLE "disha_fills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"n" integer NOT NULL,
	"step" text DEFAULT 'write' NOT NULL,
	"items" jsonb NOT NULL,
	"tries" smallint DEFAULT 0 NOT NULL,
	"made" integer DEFAULT 0 NOT NULL,
	"kept" integer DEFAULT 0 NOT NULL,
	"doubt" integer DEFAULT 0 NOT NULL,
	"sampled" integer DEFAULT 0 NOT NULL,
	"wrong" integer DEFAULT 0 NOT NULL,
	"usd" double precision DEFAULT 0 NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"done_at" timestamp with time zone,
	CONSTRAINT "disha_fills_n_unique" UNIQUE("n")
);
--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "fill" text;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "note" text;