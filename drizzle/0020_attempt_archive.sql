ALTER TABLE "exam_attempts" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "archive_key" text;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "archive_sha256" text;--> statement-breakpoint
CREATE INDEX "exam_attempts_archive_due_idx" ON "exam_attempts" USING btree ("submitted_at") WHERE archived_at is null and status = 'graded' and user_id is not null;