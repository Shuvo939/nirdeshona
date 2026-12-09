ALTER TABLE "exams" ADD COLUMN "preset" text DEFAULT 'normal' NOT NULL;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "negative_per_wrong" numeric(6, 2);--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "lock_answers" boolean DEFAULT false NOT NULL;