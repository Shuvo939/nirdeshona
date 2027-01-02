ALTER TABLE "exam_attempts" ADD COLUMN "own_ai" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "grading_jobs" ADD COLUMN "payer" text DEFAULT 'platform' NOT NULL;