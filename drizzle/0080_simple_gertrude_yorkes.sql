CREATE TABLE "ict_activity" (
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	"kind" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "ict_activity_user_id_day_kind_pk" PRIMARY KEY("user_id","day","kind")
);
--> statement-breakpoint
CREATE TABLE "ict_challenge_passes" (
	"user_id" text NOT NULL,
	"challenge" text NOT NULL,
	"code" text NOT NULL,
	"passed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ict_challenge_passes_user_id_challenge_pk" PRIMARY KEY("user_id","challenge")
);
--> statement-breakpoint
CREATE TABLE "ict_progress" (
	"user_id" text NOT NULL,
	"lesson" text NOT NULL,
	"chapter" text NOT NULL,
	"done" timestamp with time zone,
	"best_score" integer DEFAULT 0 NOT NULL,
	"last_score" integer DEFAULT 0 NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	"tries" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ict_progress_user_id_lesson_pk" PRIMARY KEY("user_id","lesson")
);
--> statement-breakpoint
CREATE TABLE "ict_projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"kind" text NOT NULL,
	"files" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ict_activity" ADD CONSTRAINT "ict_activity_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ict_challenge_passes" ADD CONSTRAINT "ict_challenge_passes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ict_progress" ADD CONSTRAINT "ict_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ict_projects" ADD CONSTRAINT "ict_projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ict_progress_user_id_updated_at_index" ON "ict_progress" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "ict_projects_user_id_updated_at_index" ON "ict_projects" USING btree ("user_id","updated_at");