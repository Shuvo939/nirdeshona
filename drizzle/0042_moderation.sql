CREATE TABLE "moderation_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"surface" text NOT NULL,
	"action" text NOT NULL,
	"categories" text[] DEFAULT '{}' NOT NULL,
	"severity" integer DEFAULT 0 NOT NULL,
	"source" text DEFAULT 'rules' NOT NULL,
	"excerpt" text,
	"hash" text,
	"ref" text,
	"reviewed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "moderation_terms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"term" text NOT NULL,
	"kind" text NOT NULL,
	"category" text DEFAULT 'abuse' NOT NULL,
	"severity" integer DEFAULT 2 NOT NULL,
	"note" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "moderation_terms_term_unique" UNIQUE("term")
);
--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "moderation" text;--> statement-breakpoint
ALTER TABLE "moderation_events" ADD CONSTRAINT "moderation_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_terms" ADD CONSTRAINT "moderation_terms_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "moderation_events_user_id_created_at_index" ON "moderation_events" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "moderation_events_created_at_index" ON "moderation_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "moderation_events_action_created_at_index" ON "moderation_events" USING btree ("action","created_at");