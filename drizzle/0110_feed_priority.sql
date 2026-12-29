CREATE TABLE "feed_priority" (
	"item_id" text PRIMARY KEY NOT NULL,
	"section" text NOT NULL,
	"start" integer NOT NULL,
	"reasons" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"by_staff" boolean DEFAULT false NOT NULL,
	"pin" text,
	"score" real NOT NULL,
	"people" real DEFAULT 0 NOT NULL,
	"used" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feed_uses" (
	"item_id" text NOT NULL,
	"who" text NOT NULL,
	"kind" text NOT NULL,
	"n" integer DEFAULT 1 NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feed_uses_item_id_who_kind_pk" PRIMARY KEY("item_id","who","kind")
);
--> statement-breakpoint
CREATE INDEX "feed_priority_section_score_index" ON "feed_priority" USING btree ("section","score");--> statement-breakpoint
CREATE INDEX "feed_uses_at_index" ON "feed_uses" USING btree ("at");