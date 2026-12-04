CREATE TYPE "public"."course_category" AS ENUM('basic', 'school', 'admission', 'jobs', 'skills');--> statement-breakpoint
CREATE TABLE "course_wishlist" (
	"user_id" text NOT NULL,
	"course_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_wishlist_user_id_course_id_pk" PRIMARY KEY("user_id","course_id")
);
--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "category" "course_category" DEFAULT 'basic' NOT NULL;--> statement-breakpoint
ALTER TABLE "course_wishlist" ADD CONSTRAINT "course_wishlist_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_wishlist" ADD CONSTRAINT "course_wishlist_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Shelves for the starter courses (other courses keep the default and can be changed in admin).
UPDATE "courses" SET "category" = 'school' WHERE "slug" = 'ssc-math-foundation';--> statement-breakpoint
UPDATE "courses" SET "category" = 'jobs' WHERE "slug" = 'job-exam-preparation';--> statement-breakpoint
UPDATE "courses" SET "category" = 'skills' WHERE "slug" = 'study-smart';
