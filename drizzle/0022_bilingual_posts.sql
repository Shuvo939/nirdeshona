CREATE TYPE "public"."translation_status" AS ENUM('original', 'human', 'ai_draft', 'needs_review');--> statement-breakpoint
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"original_locale" text DEFAULT 'bn' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "post_id" uuid;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "translation_status" "translation_status" DEFAULT 'original' NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "based_on_hash" text;--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "articles_post_id_locale_index" ON "articles" USING btree ("post_id","locale");