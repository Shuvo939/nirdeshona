CREATE TABLE "ai_free_use" (
	"day" date NOT NULL,
	"who" text NOT NULL,
	"job" text NOT NULL,
	"n" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "ai_free_use_day_who_job_pk" PRIMARY KEY("day","who","job")
);
--> statement-breakpoint
CREATE TABLE "ai_tasks" (
	"task" text PRIMARY KEY NOT NULL,
	"provider" text,
	"model" text,
	"prev_provider" text,
	"prev_model" text,
	"by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_calls" ADD COLUMN "neurons" real;--> statement-breakpoint
ALTER TABLE "ai_tasks" ADD CONSTRAINT "ai_tasks_by_users_id_fk" FOREIGN KEY ("by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_free_use_day_index" ON "ai_free_use" USING btree ("day");