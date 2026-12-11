ALTER TABLE "exams" ADD COLUMN "join_code" text;--> statement-breakpoint
ALTER TABLE "exams" ADD CONSTRAINT "exams_joinCode_unique" UNIQUE("join_code");