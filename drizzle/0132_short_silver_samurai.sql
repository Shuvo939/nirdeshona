CREATE TABLE "grading_shadows" (
	"answer_id" uuid PRIMARY KEY NOT NULL,
	"question_id" uuid NOT NULL,
	"provider" text,
	"model" text,
	"prompt_version" text NOT NULL,
	"old_score" numeric(6, 2) NOT NULL,
	"new_score" numeric(6, 2),
	"max_score" numeric(6, 2) NOT NULL,
	"unsure" boolean DEFAULT false NOT NULL,
	"checks" jsonb,
	"problem" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "grading_shadows" ADD CONSTRAINT "grading_shadows_answer_id_attempt_answers_id_fk" FOREIGN KEY ("answer_id") REFERENCES "public"."attempt_answers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grading_shadows" ADD CONSTRAINT "grading_shadows_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "grading_shadows_created_at_index" ON "grading_shadows" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "grading_shadows_question_id_index" ON "grading_shadows" USING btree ("question_id");