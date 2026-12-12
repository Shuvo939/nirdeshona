CREATE TABLE "exam_patterns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"template" text,
	"level_id" uuid,
	"sections" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"duration_minutes" integer DEFAULT 30 NOT NULL,
	"negative_per_wrong" numeric(6, 2),
	"preset" text DEFAULT 'normal' NOT NULL,
	"pass_percent" smallint,
	"locale" text DEFAULT 'bn' NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exam_questions" ADD COLUMN "section" smallint;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "pattern_id" uuid;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "chapter_id" uuid;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "draw_plan" jsonb;--> statement-breakpoint
ALTER TABLE "exam_patterns" ADD CONSTRAINT "exam_patterns_level_id_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_patterns" ADD CONSTRAINT "exam_patterns_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exams" ADD CONSTRAINT "exams_pattern_id_exam_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."exam_patterns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exams" ADD CONSTRAINT "exams_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;