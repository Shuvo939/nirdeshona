CREATE TABLE "feed_memory_trash" (
	"user_id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"cleared_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "feed_memory_trash" ADD CONSTRAINT "feed_memory_trash_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feed_memory_trash_cleared_at_index" ON "feed_memory_trash" USING btree ("cleared_at");--> statement-breakpoint
-- The free trial is 7 days (27 Dec 2026). A trial already running keeps the length it was started with.
UPDATE "plans" SET "trial_days" = 7, "updated_at" = now() WHERE "trial_days" = 14;--> statement-breakpoint
UPDATE "help_articles" SET "body" = replace(replace("body", '**ফ্রি ট্রায়াল:** ১৪ দিন', '**ফ্রি ট্রায়াল:** ৭ দিন'), '**Free trial:** 14 days', '**Free trial:** 7 days') WHERE "slug" = 'pro-and-free-trial';
