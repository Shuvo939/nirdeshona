ALTER TYPE "public"."answer_status" ADD VALUE 'waiting';--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "grading_payer" text;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "grading_credits" integer DEFAULT 0 NOT NULL;