CREATE TABLE "kit_activity" (
	"user_id" text NOT NULL,
	"course" text NOT NULL,
	"day" date NOT NULL,
	"kind" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "kit_activity_user_id_course_day_kind_pk" PRIMARY KEY("user_id","course","day","kind")
);
--> statement-breakpoint
CREATE TABLE "kit_passes" (
	"user_id" text NOT NULL,
	"course" text NOT NULL,
	"challenge" text NOT NULL,
	"best" integer DEFAULT 0 NOT NULL,
	"passed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kit_passes_user_id_course_challenge_pk" PRIMARY KEY("user_id","course","challenge")
);
--> statement-breakpoint
CREATE TABLE "kit_prefs" (
	"user_id" text NOT NULL,
	"course" text NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"marks" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kit_prefs_user_id_course_pk" PRIMARY KEY("user_id","course")
);
--> statement-breakpoint
CREATE TABLE "kit_progress" (
	"user_id" text NOT NULL,
	"course" text NOT NULL,
	"lesson" text NOT NULL,
	"done" timestamp with time zone,
	"best_score" integer DEFAULT 0 NOT NULL,
	"last_score" integer DEFAULT 0 NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	"tries" integer DEFAULT 0 NOT NULL,
	"answers" jsonb,
	"history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"parts" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kit_progress_user_id_course_lesson_pk" PRIMARY KEY("user_id","course","lesson")
);
--> statement-breakpoint
ALTER TABLE "kit_activity" ADD CONSTRAINT "kit_activity_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kit_passes" ADD CONSTRAINT "kit_passes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kit_prefs" ADD CONSTRAINT "kit_prefs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kit_progress" ADD CONSTRAINT "kit_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kit_progress_course_lesson_index" ON "kit_progress" USING btree ("course","lesson");