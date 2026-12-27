ALTER TABLE "grading_reviews" DROP CONSTRAINT "grading_reviews_reviewer_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "grading_reviews" ALTER COLUMN "reviewer_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "grading_reviews" ADD CONSTRAINT "grading_reviews_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;