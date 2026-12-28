CREATE TABLE "quote_author_follows" (
	"author_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quote_author_follows_author_id_user_id_pk" PRIMARY KEY("author_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "quote_authors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name_bn" text DEFAULT '' NOT NULL,
	"name_en" text DEFAULT '' NOT NULL,
	"aliases" text[] DEFAULT '{}'::text[] NOT NULL,
	"bio_bn" text,
	"bio_en" text,
	"born_year" integer,
	"born_day" text,
	"died_year" integer,
	"died_day" text,
	"photo_url" text,
	"photo_credit" text,
	"merged_into" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quote_authors_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "quote_tags" (
	"slug" text PRIMARY KEY NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "author_id" uuid;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "tags" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "source_state" text DEFAULT 'unsure' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "context" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "meaning" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "original" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "translator" text;--> statement-breakpoint
ALTER TABLE "quote_author_follows" ADD CONSTRAINT "quote_author_follows_author_id_quote_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."quote_authors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_author_follows" ADD CONSTRAINT "quote_author_follows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quote_author_follows_user_id_index" ON "quote_author_follows" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "quote_authors_born_day_index" ON "quote_authors" USING btree ("born_day");--> statement-breakpoint
CREATE INDEX "quote_authors_died_day_index" ON "quote_authors" USING btree ("died_day");--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_author_id_quote_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."quote_authors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quotes_author_id_index" ON "quotes" USING btree ("author_id");