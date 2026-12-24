CREATE TABLE "sathi_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"locale" text NOT NULL,
	"question" text NOT NULL,
	"norm" text NOT NULL,
	"keywords" text[] DEFAULT '{}' NOT NULL,
	"answers" jsonb NOT NULL,
	"kind" text DEFAULT 'help' NOT NULL,
	"source" text DEFAULT 'ai' NOT NULL,
	"status" text DEFAULT 'live' NOT NULL,
	"provider" text,
	"model" text,
	"uses" integer DEFAULT 0 NOT NULL,
	"edited_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD CONSTRAINT "sathi_answers_edited_by_users_id_fk" FOREIGN KEY ("edited_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "sathi_answers_locale_norm_index" ON "sathi_answers" USING btree ("locale","norm");--> statement-breakpoint
CREATE INDEX "sathi_answers_status_updated_at_index" ON "sathi_answers" USING btree ("status","updated_at");