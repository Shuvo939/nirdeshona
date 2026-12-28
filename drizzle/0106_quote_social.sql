ALTER TYPE "public"."report_target" ADD VALUE 'quote';--> statement-breakpoint
CREATE TABLE "quote_collection_items" (
	"collection_id" uuid NOT NULL,
	"quote_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quote_collection_items_collection_id_quote_id_pk" PRIMARY KEY("collection_id","quote_id")
);
--> statement-breakpoint
CREATE TABLE "quote_collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"trashed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quote_days" (
	"day" date NOT NULL,
	"locale" text NOT NULL,
	"quote_id" uuid NOT NULL,
	"planned" boolean DEFAULT false NOT NULL,
	CONSTRAINT "quote_days_day_locale_pk" PRIMARY KEY("day","locale")
);
--> statement-breakpoint
ALTER TABLE "comments" DROP CONSTRAINT "comments_one_target";--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "quote_id" uuid;--> statement-breakpoint
ALTER TABLE "quote_likes" ADD COLUMN "kind" "reaction_kind" DEFAULT 'like' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "submitted_by" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "share_image" text;--> statement-breakpoint
ALTER TABLE "notification_prefs" ADD COLUMN "quote_hour" integer;--> statement-breakpoint
ALTER TABLE "notification_prefs" ADD COLUMN "last_quote_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quote_collection_items" ADD CONSTRAINT "quote_collection_items_collection_id_quote_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."quote_collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_collection_items" ADD CONSTRAINT "quote_collection_items_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_collections" ADD CONSTRAINT "quote_collections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_days" ADD CONSTRAINT "quote_days_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quote_collection_items_quote_id_index" ON "quote_collection_items" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "quote_collections_user_id_updated_at_index" ON "quote_collections" USING btree ("user_id","updated_at");--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_submitted_by_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_quote_id_created_at_index" ON "comments" USING btree ("quote_id","created_at");--> statement-breakpoint
CREATE INDEX "quotes_submitted_by_index" ON "quotes" USING btree ("submitted_by");--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_one_target" CHECK (num_nonnulls("comments"."article_id", "comments"."lesson_id", "comments"."thread_id", "comments"."course_id", "comments"."quote_id") = 1);