CREATE TYPE "public"."qgen_job_status" AS ENUM('queued', 'running', 'done', 'stopped', 'failed');--> statement-breakpoint
CREATE TABLE "qgen_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"level_id" uuid,
	"subject_id" uuid NOT NULL,
	"chapter_id" uuid,
	"types" text[] NOT NULL,
	"count" smallint NOT NULL,
	"mix" jsonb NOT NULL,
	"language" text DEFAULT 'bn' NOT NULL,
	"instructions" text,
	"status" "qgen_job_status" DEFAULT 'queued' NOT NULL,
	"prompt_version" text NOT NULL,
	"asked" smallint DEFAULT 0 NOT NULL,
	"made" smallint DEFAULT 0 NOT NULL,
	"ai_checked" smallint DEFAULT 0 NOT NULL,
	"to_review" smallint DEFAULT 0 NOT NULL,
	"dropped" smallint DEFAULT 0 NOT NULL,
	"duplicates" smallint DEFAULT 0 NOT NULL,
	"calls" integer DEFAULT 0 NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"cost_usd" numeric(10, 5) DEFAULT 0 NOT NULL,
	"drop_reasons" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"error" text,
	"requested_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "question_ai_meta" (
	"question_id" uuid PRIMARY KEY NOT NULL,
	"job_id" uuid,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"verdict" text NOT NULL,
	"verifier_provider" text,
	"verifier_model" text,
	"confidence" numeric(3, 2),
	"notes" text,
	"checks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cost_usd" numeric(10, 6) DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "qgen_jobs" ADD CONSTRAINT "qgen_jobs_level_id_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qgen_jobs" ADD CONSTRAINT "qgen_jobs_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qgen_jobs" ADD CONSTRAINT "qgen_jobs_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qgen_jobs" ADD CONSTRAINT "qgen_jobs_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_ai_meta" ADD CONSTRAINT "question_ai_meta_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_ai_meta" ADD CONSTRAINT "question_ai_meta_job_id_qgen_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."qgen_jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "qgen_jobs_created_at_index" ON "qgen_jobs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "qgen_jobs_status_index" ON "qgen_jobs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "question_ai_meta_job_id_index" ON "question_ai_meta" USING btree ("job_id");