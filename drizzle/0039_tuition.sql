ALTER TYPE "public"."report_target" ADD VALUE 'tuition';--> statement-breakpoint
CREATE TABLE "tuition_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"tutor_id" text NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"phone" text NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tuition_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"level_slug" text NOT NULL,
	"subjects" text[] DEFAULT '{}'::text[] NOT NULL,
	"medium" text NOT NULL,
	"mode" text NOT NULL,
	"district" text NOT NULL,
	"area" text DEFAULT '' NOT NULL,
	"students" smallint DEFAULT 1 NOT NULL,
	"student_gender" text,
	"tutor_gender" text DEFAULT 'any' NOT NULL,
	"salary" integer NOT NULL,
	"days_per_week" smallint NOT NULL,
	"time" text DEFAULT '' NOT NULL,
	"requirements" text DEFAULT '' NOT NULL,
	"phone" text NOT NULL,
	"applications" integer DEFAULT 0 NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"filled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tuition_applications" ADD CONSTRAINT "tuition_applications_post_id_tuition_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."tuition_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tuition_applications" ADD CONSTRAINT "tuition_applications_tutor_id_users_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tuition_posts" ADD CONSTRAINT "tuition_posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tuition_applications_post_id_tutor_id_index" ON "tuition_applications" USING btree ("post_id","tutor_id");--> statement-breakpoint
CREATE INDEX "tuition_applications_tutor_id_created_at_index" ON "tuition_applications" USING btree ("tutor_id","created_at");--> statement-breakpoint
CREATE INDEX "tuition_posts_status_created_at_index" ON "tuition_posts" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "tuition_posts_district_level_slug_index" ON "tuition_posts" USING btree ("district","level_slug");--> statement-breakpoint
CREATE INDEX "tuition_posts_author_id_created_at_index" ON "tuition_posts" USING btree ("author_id","created_at");