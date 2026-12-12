CREATE TABLE "circular_follows" (
	"user_id" text NOT NULL,
	"circular_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deadline_reminded_at" timestamp with time zone,
	"exam_reminded_at" timestamp with time zone,
	CONSTRAINT "circular_follows_user_id_circular_id_pk" PRIMARY KEY("user_id","circular_id")
);
--> statement-breakpoint
CREATE TABLE "circulars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"kind" text DEFAULT 'job' NOT NULL,
	"title_bn" text NOT NULL,
	"title_en" text,
	"organization" text NOT NULL,
	"level_id" uuid,
	"pattern_id" uuid,
	"summary" text DEFAULT '' NOT NULL,
	"posts" integer,
	"eligibility" text DEFAULT '' NOT NULL,
	"fee" text DEFAULT '' NOT NULL,
	"apply_from" date,
	"apply_until" date,
	"exam_date" date,
	"exam_note" text DEFAULT '' NOT NULL,
	"apply_url" text,
	"source_url" text,
	"file_key" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "circulars_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "circular_follows" ADD CONSTRAINT "circular_follows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "circular_follows" ADD CONSTRAINT "circular_follows_circular_id_circulars_id_fk" FOREIGN KEY ("circular_id") REFERENCES "public"."circulars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "circulars" ADD CONSTRAINT "circulars_level_id_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "circulars" ADD CONSTRAINT "circulars_pattern_id_exam_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."exam_patterns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "circulars" ADD CONSTRAINT "circulars_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "circular_follows_circular_id_index" ON "circular_follows" USING btree ("circular_id");--> statement-breakpoint
CREATE INDEX "circulars_status_apply_until_index" ON "circulars" USING btree ("status","apply_until");--> statement-breakpoint
CREATE INDEX "circulars_exam_date_index" ON "circulars" USING btree ("exam_date");