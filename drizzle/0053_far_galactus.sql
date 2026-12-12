CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE TYPE "public"."question_source_kind" AS ENUM('past_paper', 'book', 'ai', 'teacher');--> statement-breakpoint
ALTER TYPE "public"."question_status" ADD VALUE 'ai_checked';--> statement-breakpoint
ALTER TYPE "public"."question_status" ADD VALUE 'rejected';--> statement-breakpoint
CREATE TABLE "question_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"snapshot" jsonb NOT NULL,
	"changed_by" text,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"kind" "question_source_kind" NOT NULL,
	"authority" text,
	"exam" text,
	"year" smallint,
	"paper_ref" text,
	"file_key" text,
	"page" smallint,
	"note" text,
	"verified_by" text,
	"verified_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "text_hash" text;--> statement-breakpoint
ALTER TABLE "question_revisions" ADD CONSTRAINT "question_revisions_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_revisions" ADD CONSTRAINT "question_revisions_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_sources" ADD CONSTRAINT "question_sources_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_sources" ADD CONSTRAINT "question_sources_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_sources" ADD CONSTRAINT "question_sources_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "question_revisions_question_id_version_index" ON "question_revisions" USING btree ("question_id","version");--> statement-breakpoint
CREATE INDEX "question_sources_question_id_index" ON "question_sources" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "question_sources_kind_authority_year_index" ON "question_sources" USING btree ("kind","authority","year");--> statement-breakpoint
CREATE INDEX "questions_text_hash_index" ON "questions" USING btree ("text_hash");--> statement-breakpoint
CREATE INDEX "questions_stem_trgm_idx" ON "questions" USING gin ("stem" gin_trgm_ops);