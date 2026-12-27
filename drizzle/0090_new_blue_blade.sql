CREATE TABLE "grading_verdicts" (
	"key" text PRIMARY KEY NOT NULL,
	"question_id" uuid NOT NULL,
	"score" numeric(6, 2) NOT NULL,
	"criteria" jsonb,
	"checks" jsonb,
	"feedback" text DEFAULT '' NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"corrected_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "grader" text;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "grader_alert_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "grading_results" ADD COLUMN "payer" text DEFAULT 'platform' NOT NULL;--> statement-breakpoint
ALTER TABLE "grading_results" ADD COLUMN "checks" jsonb;--> statement-breakpoint
ALTER TABLE "grading_results" ADD COLUMN "verdict_key" text;--> statement-breakpoint
ALTER TABLE "grading_results" ADD COLUMN "remembered" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "rubrics" ADD COLUMN "checks_status" text DEFAULT 'draft' NOT NULL;--> statement-breakpoint
ALTER TABLE "rubrics" ADD COLUMN "checks_approved_by" text;--> statement-breakpoint
ALTER TABLE "rubrics" ADD COLUMN "checks_approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "grading_verdicts" ADD CONSTRAINT "grading_verdicts_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "grading_verdicts_question_id_index" ON "grading_verdicts" USING btree ("question_id");--> statement-breakpoint
ALTER TABLE "rubrics" ADD CONSTRAINT "rubrics_checks_approved_by_users_id_fk" FOREIGN KEY ("checks_approved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;