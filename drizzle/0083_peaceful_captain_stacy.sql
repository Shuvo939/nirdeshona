ALTER TABLE "ict_progress" ADD COLUMN "answers" jsonb;--> statement-breakpoint
ALTER TABLE "ict_progress" ADD COLUMN "history" jsonb DEFAULT '[]'::jsonb NOT NULL;