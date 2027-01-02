CREATE TABLE "ai_eval_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"sample" text NOT NULL,
	"repeat" integer DEFAULT 0 NOT NULL,
	"subject" text NOT NULL,
	"valid" boolean NOT NULL,
	"first_try" boolean NOT NULL,
	"problems" text[] DEFAULT '{}' NOT NULL,
	"verdicts" jsonb,
	"expected" jsonb,
	"score" numeric(6, 2),
	"expected_score" numeric(6, 2),
	"output" text,
	"approved" boolean,
	"input_tokens" integer,
	"output_tokens" integer,
	"latency_ms" integer
);
--> statement-breakpoint
CREATE TABLE "ai_eval_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"tool" text NOT NULL,
	"prompt_version" text NOT NULL,
	"origin" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"total" integer NOT NULL,
	"done" integer DEFAULT 0 NOT NULL,
	"numbers" jsonb,
	"holdout" jsonb,
	"by_subject" jsonb,
	"passed" boolean,
	"passed_subjects" text[] DEFAULT '{}' NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ai_eval_samples" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"rubric_id" uuid NOT NULL,
	"subject" text NOT NULL,
	"answer" text NOT NULL,
	"first" jsonb NOT NULL,
	"first_by" text,
	"second" jsonb,
	"second_by" text,
	"final" jsonb,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_eval_items" ADD CONSTRAINT "ai_eval_items_run_id_ai_eval_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."ai_eval_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_eval_runs" ADD CONSTRAINT "ai_eval_runs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_eval_samples" ADD CONSTRAINT "ai_eval_samples_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_eval_samples" ADD CONSTRAINT "ai_eval_samples_first_by_users_id_fk" FOREIGN KEY ("first_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_eval_samples" ADD CONSTRAINT "ai_eval_samples_second_by_users_id_fk" FOREIGN KEY ("second_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ai_eval_items_run_id_sample_repeat_index" ON "ai_eval_items" USING btree ("run_id","sample","repeat");--> statement-breakpoint
CREATE INDEX "ai_eval_runs_provider_model_tool_created_at_index" ON "ai_eval_runs" USING btree ("provider","model","tool","created_at");--> statement-breakpoint
CREATE INDEX "ai_eval_runs_created_at_index" ON "ai_eval_runs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "ai_eval_samples_question_id_index" ON "ai_eval_samples" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "ai_eval_samples_active_created_at_index" ON "ai_eval_samples" USING btree ("active","created_at");