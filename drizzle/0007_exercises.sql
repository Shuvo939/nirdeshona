CREATE TYPE "public"."exercise_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TABLE "exercise_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exercise_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"score" real NOT NULL,
	"max" real NOT NULL,
	"percent" smallint NOT NULL,
	"passed" boolean NOT NULL,
	"checked_by" text NOT NULL,
	"marks" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"locale" text DEFAULT 'bn' NOT NULL,
	"kind" text NOT NULL,
	"source" text NOT NULL,
	"data" jsonb NOT NULL,
	"settings" jsonb NOT NULL,
	"explanation" text,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"status" "exercise_status" DEFAULT 'draft' NOT NULL,
	"created_by" text,
	"updated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercises_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "exercise_attempts" ADD CONSTRAINT "exercise_attempts_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempts" ADD CONSTRAINT "exercise_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercise_attempts_exercise_id_created_at_index" ON "exercise_attempts" USING btree ("exercise_id","created_at");--> statement-breakpoint
CREATE INDEX "exercise_attempts_user_id_exercise_id_index" ON "exercise_attempts" USING btree ("user_id","exercise_id");--> statement-breakpoint
CREATE INDEX "exercises_status_updated_at_index" ON "exercises" USING btree ("status","updated_at");--> statement-breakpoint
CREATE INDEX "exercises_kind_index" ON "exercises" USING btree ("kind");