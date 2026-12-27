CREATE TABLE "disha_replies" (
	"id" uuid PRIMARY KEY NOT NULL,
	"locale" text NOT NULL,
	"query" text,
	"source" text NOT NULL,
	"source_id" text,
	"topic" text DEFAULT 'other' NOT NULL,
	"page" text,
	"member" boolean DEFAULT false NOT NULL,
	"ms" integer DEFAULT 0 NOT NULL,
	"error" text,
	"model" text,
	"version" text,
	"rating" smallint,
	"rated_by" text,
	"chat_rating" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disha_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reply_id" uuid,
	"user_id" text,
	"locale" text NOT NULL,
	"reason" text NOT NULL,
	"question" text NOT NULL,
	"norm" text NOT NULL,
	"answer" text NOT NULL,
	"before" jsonb,
	"comment" text,
	"expected" text,
	"source" text,
	"source_id" text,
	"model" text,
	"version" text,
	"page" text,
	"receipt" text,
	"refunded" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"assigned_to" text,
	"notes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"reply" text,
	"decided_by" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "helped" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "unhelpful" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "aliases" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "first" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "human" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "trashed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "trashed_by" text;--> statement-breakpoint
ALTER TABLE "disha_reports" ADD CONSTRAINT "disha_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disha_reports" ADD CONSTRAINT "disha_reports_assigned_to_users_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disha_reports" ADD CONSTRAINT "disha_reports_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "disha_replies_created_at_index" ON "disha_replies" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "disha_replies_source_id_index" ON "disha_replies" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "disha_replies_rating_created_at_index" ON "disha_replies" USING btree ("rating","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "disha_reports_reply_id_index" ON "disha_reports" USING btree ("reply_id");--> statement-breakpoint
CREATE INDEX "disha_reports_status_created_at_index" ON "disha_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "disha_reports_locale_norm_index" ON "disha_reports" USING btree ("locale","norm");--> statement-breakpoint
CREATE INDEX "disha_reports_user_id_index" ON "disha_reports" USING btree ("user_id");