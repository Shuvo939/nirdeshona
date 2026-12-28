CREATE TABLE "disha_chats" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"subject" text DEFAULT 'other' NOT NULL,
	"msgs" jsonb NOT NULL,
	"trashed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "disha_chats" ADD CONSTRAINT "disha_chats_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "disha_chats_user_id_updated_at_index" ON "disha_chats" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "disha_chats_trashed_at_index" ON "disha_chats" USING btree ("trashed_at");