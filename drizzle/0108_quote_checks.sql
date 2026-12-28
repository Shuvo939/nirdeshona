ALTER TABLE "quotes" ADD COLUMN "checked_url" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "checked_by" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "staff_note" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_checked_by_users_id_fk" FOREIGN KEY ("checked_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;