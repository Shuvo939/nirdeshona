CREATE TABLE "paper_imports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"file_key" text NOT NULL,
	"mime" text NOT NULL,
	"file_name" text,
	"level_id" uuid,
	"subject_id" uuid NOT NULL,
	"chapter_id" uuid,
	"authority" text,
	"exam" text NOT NULL,
	"year" smallint,
	"paper_ref" text,
	"language" text DEFAULT 'bn' NOT NULL,
	"status" "qgen_job_status" DEFAULT 'queued' NOT NULL,
	"prompt_version" text NOT NULL,
	"found" smallint DEFAULT 0 NOT NULL,
	"made" smallint DEFAULT 0 NOT NULL,
	"key_on_paper" smallint DEFAULT 0 NOT NULL,
	"dropped" smallint DEFAULT 0 NOT NULL,
	"duplicates" smallint DEFAULT 0 NOT NULL,
	"skipped" smallint DEFAULT 0 NOT NULL,
	"verified" smallint DEFAULT 0 NOT NULL,
	"calls" integer DEFAULT 0 NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"cost_usd" numeric(10, 5) DEFAULT 0 NOT NULL,
	"error" text,
	"requested_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "question_sources" ADD COLUMN "import_id" uuid;--> statement-breakpoint
ALTER TABLE "paper_imports" ADD CONSTRAINT "paper_imports_level_id_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paper_imports" ADD CONSTRAINT "paper_imports_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paper_imports" ADD CONSTRAINT "paper_imports_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paper_imports" ADD CONSTRAINT "paper_imports_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "paper_imports_created_at_index" ON "paper_imports" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "question_sources" ADD CONSTRAINT "question_sources_import_id_paper_imports_id_fk" FOREIGN KEY ("import_id") REFERENCES "public"."paper_imports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "question_sources_import_id_index" ON "question_sources" USING btree ("import_id");