ALTER TABLE "exam_attempts" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "guest_id" text;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "guest_access" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "exam_attempts_guest_id_index" ON "exam_attempts" USING btree ("guest_id");