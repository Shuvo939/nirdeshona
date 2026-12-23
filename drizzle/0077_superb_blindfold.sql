CREATE TABLE "feed_interests" (
	"user_id" text NOT NULL,
	"key" text NOT NULL,
	"score" real DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feed_interests_user_id_key_pk" PRIMARY KEY("user_id","key")
);
--> statement-breakpoint
CREATE TABLE "feed_item_state" (
	"user_id" text NOT NULL,
	"item_id" text NOT NULL,
	"seen" integer DEFAULT 0 NOT NULL,
	"dwell_ms" integer DEFAULT 0 NOT NULL,
	"opened_at" timestamp with time zone,
	"hidden" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feed_item_state_user_id_item_id_pk" PRIMARY KEY("user_id","item_id")
);
--> statement-breakpoint
ALTER TABLE "feed_interests" ADD CONSTRAINT "feed_interests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feed_item_state" ADD CONSTRAINT "feed_item_state_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feed_item_state_user_id_updated_at_index" ON "feed_item_state" USING btree ("user_id","updated_at");