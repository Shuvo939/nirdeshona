CREATE TABLE "kit_papers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"course" text NOT NULL,
	"kind" text NOT NULL,
	"ref" text,
	"title" text DEFAULT '' NOT NULL,
	"sets" jsonb NOT NULL,
	"show" text DEFAULT 'end' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	"given" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"flags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone,
	"result" jsonb
);
--> statement-breakpoint
ALTER TABLE "kit_papers" ADD CONSTRAINT "kit_papers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kit_papers_user_id_course_started_at_index" ON "kit_papers" USING btree ("user_id","course","started_at");