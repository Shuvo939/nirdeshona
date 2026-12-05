CREATE TABLE "course_review_votes" (
	"voter_id" text NOT NULL,
	"reviewer_id" text NOT NULL,
	"course_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_review_votes_voter_id_reviewer_id_course_id_pk" PRIMARY KEY("voter_id","reviewer_id","course_id")
);
--> statement-breakpoint
ALTER TABLE "lesson_notes" DROP CONSTRAINT "lesson_notes_user_id_lesson_id_pk";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "username" text;--> statement-breakpoint
ALTER TABLE "course_reviews" ADD COLUMN "reply" text;--> statement-breakpoint
ALTER TABLE "course_reviews" ADD COLUMN "reply_by" text;--> statement-breakpoint
ALTER TABLE "course_reviews" ADD COLUMN "replied_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "lesson_notes" ADD COLUMN "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "lesson_notes" ADD COLUMN "color" text;--> statement-breakpoint
ALTER TABLE "lesson_notes" ADD COLUMN "pinned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "lesson_notes" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "course_review_votes" ADD CONSTRAINT "course_review_votes_voter_id_users_id_fk" FOREIGN KEY ("voter_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_review_votes" ADD CONSTRAINT "course_review_votes_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_review_votes" ADD CONSTRAINT "course_review_votes_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "course_review_votes_reviewer_id_course_id_index" ON "course_review_votes" USING btree ("reviewer_id","course_id");--> statement-breakpoint
ALTER TABLE "course_reviews" ADD CONSTRAINT "course_reviews_reply_by_users_id_fk" FOREIGN KEY ("reply_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_notes_user_id_lesson_id_index" ON "lesson_notes" USING btree ("user_id","lesson_id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_unique" UNIQUE("username");--> statement-breakpoint
UPDATE "lesson_notes" SET "created_at" = "updated_at";