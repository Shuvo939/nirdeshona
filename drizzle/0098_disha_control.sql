CREATE TABLE "disha_config" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"version" integer NOT NULL,
	"data" jsonb NOT NULL,
	"note" text,
	"by" text,
	"published_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disha_test_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"draft" boolean DEFAULT false NOT NULL,
	"version" integer,
	"with_ai" boolean DEFAULT false NOT NULL,
	"total" integer NOT NULL,
	"results" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"by" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "disha_tests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"locale" text NOT NULL,
	"question" text NOT NULL,
	"norm" text NOT NULL,
	"as" text DEFAULT 'guest' NOT NULL,
	"path" text DEFAULT '/' NOT NULL,
	"expect_source" text,
	"expect_id" text,
	"includes" text[] DEFAULT '{}' NOT NULL,
	"report_id" uuid,
	"created_by" text,
	"trashed_at" timestamp with time zone,
	"trashed_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "disha_config" ADD CONSTRAINT "disha_config_by_users_id_fk" FOREIGN KEY ("by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disha_test_runs" ADD CONSTRAINT "disha_test_runs_by_users_id_fk" FOREIGN KEY ("by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disha_tests" ADD CONSTRAINT "disha_tests_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "disha_config_one_live" ON "disha_config" USING btree ("kind","status") WHERE "disha_config"."status" in ('draft', 'live');--> statement-breakpoint
CREATE UNIQUE INDEX "disha_config_kind_version_index" ON "disha_config" USING btree ("kind","version");--> statement-breakpoint
CREATE INDEX "disha_test_runs_started_at_index" ON "disha_test_runs" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "disha_tests_trashed_at_created_at_index" ON "disha_tests" USING btree ("trashed_at","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "disha_tests_same" ON "disha_tests" USING btree ("locale","norm","as","path") WHERE "disha_tests"."trashed_at" is null;