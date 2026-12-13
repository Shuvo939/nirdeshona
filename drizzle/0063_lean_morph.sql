CREATE TABLE "coach_reports" (
	"user_id" text PRIMARY KEY NOT NULL,
	"lang" text DEFAULT 'bn' NOT NULL,
	"stats_hash" text NOT NULL,
	"plan" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "coach_reports" ADD CONSTRAINT "coach_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;