CREATE TABLE "study_focus" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	"seconds" integer NOT NULL,
	"label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"day" date,
	"start_min" smallint,
	"minutes" smallint NOT NULL,
	"title" text NOT NULL,
	"note" text,
	"activity" text DEFAULT 'read' NOT NULL,
	"subject_id" uuid,
	"chapter_id" uuid,
	"course_id" uuid,
	"source" text DEFAULT 'self' NOT NULL,
	"batch" uuid,
	"pos" smallint DEFAULT 0 NOT NULL,
	"moved_from" text,
	"done_at" timestamp with time zone,
	"auto" boolean DEFAULT false NOT NULL,
	"trashed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "coach_reports" ADD COLUMN "batch" uuid;--> statement-breakpoint
ALTER TABLE "study_checks" ADD COLUMN "auto" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "study_plans" ADD COLUMN "remind_min" smallint;--> statement-breakpoint
ALTER TABLE "study_plans" ADD COLUMN "setup" jsonb;--> statement-breakpoint
ALTER TABLE "study_plans" ADD COLUMN "missed_until" date;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD COLUMN "activity" text DEFAULT 'read' NOT NULL;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD COLUMN "subject_id" uuid;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD COLUMN "chapter_id" uuid;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD COLUMN "course_id" uuid;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD COLUMN "trashed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "study_focus" ADD CONSTRAINT "study_focus_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "study_focus_user_id_day_index" ON "study_focus" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "study_tasks_user_id_day_index" ON "study_tasks" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "study_tasks_user_id_batch_index" ON "study_tasks" USING btree ("user_id","batch");--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;