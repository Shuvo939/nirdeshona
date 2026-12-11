CREATE TYPE "public"."syllabus_kind" AS ENUM('paper', 'chapter', 'topic');--> statement-breakpoint
ALTER TABLE "chapters" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "chapters" ADD COLUMN "kind" "syllabus_kind" DEFAULT 'chapter' NOT NULL;--> statement-breakpoint
ALTER TABLE "chapters" ADD COLUMN "path" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "chapters" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "levels" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "levels" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "subjects" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "chapters" ADD CONSTRAINT "chapters_parent_id_chapters_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "levels" ADD CONSTRAINT "levels_parent_id_levels_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."levels"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chapters_parent_id_index" ON "chapters" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "chapters_path_idx" ON "chapters" USING btree ("path" text_pattern_ops);--> statement-breakpoint
CREATE INDEX "levels_parent_id_index" ON "levels" USING btree ("parent_id");--> statement-breakpoint
UPDATE "chapters" SET "path" = '/' || "id" || '/' WHERE "path" = '';