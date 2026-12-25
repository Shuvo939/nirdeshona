CREATE TYPE "public"."course_access" AS ENUM('free', 'pro', 'mixed');--> statement-breakpoint
CREATE TABLE "course_grants" (
	"user_id" text NOT NULL,
	"course_id" uuid NOT NULL,
	"source" text DEFAULT 'admin' NOT NULL,
	"ends_at" timestamp with time zone,
	"granted_by" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_grants_user_id_course_id_pk" PRIMARY KEY("user_id","course_id")
);
--> statement-breakpoint
ALTER TABLE "course_lessons" ADD COLUMN "pro" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "course_lessons" ADD COLUMN "builtin_key" text;--> statement-breakpoint
ALTER TABLE "course_modules" ADD COLUMN "builtin_key" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "access" "course_access" DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "price_bdt" integer;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "compare_bdt" integer;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "builtin" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "pro_features" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "course_grants" ADD CONSTRAINT "course_grants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_grants" ADD CONSTRAINT "course_grants_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_grants" ADD CONSTRAINT "course_grants_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "course_grants_course_id_index" ON "course_grants" USING btree ("course_id");--> statement-breakpoint
CREATE UNIQUE INDEX "course_lessons_course_id_builtin_key_index" ON "course_lessons" USING btree ("course_id","builtin_key");--> statement-breakpoint
CREATE UNIQUE INDEX "course_modules_course_id_builtin_key_index" ON "course_modules" USING btree ("course_id","builtin_key");--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_builtin_unique" UNIQUE("builtin");