ALTER TABLE "answer_keys" ADD COLUMN "gap_notes" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "answer_keys" ADD COLUMN "gap_marks" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "question_options" ADD COLUMN "explanation" text;