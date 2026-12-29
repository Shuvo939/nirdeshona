CREATE TABLE "ai_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"model" text NOT NULL,
	"items" jsonb NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"done_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "credit_choices" (
	"user_id" text PRIMARY KEY NOT NULL,
	"up_to" integer DEFAULT 0 NOT NULL,
	"per_day" integer,
	"per_month" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disha_working" (
	"key" text PRIMARY KEY NOT NULL,
	"until" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "keys" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "checked" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "checking" text;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "forms" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "rule" jsonb;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "basis" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "sources" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "access" text;--> statement-breakpoint
ALTER TABLE "credit_choices" ADD CONSTRAINT "credit_choices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_batches_status_kind_index" ON "ai_batches" USING btree ("status","kind");--> statement-breakpoint
CREATE INDEX "sathi_answers_keys_idx" ON "sathi_answers" USING gin ("keys");--> statement-breakpoint
CREATE INDEX "sathi_answers_checking_idx" ON "sathi_answers" USING btree ("updated_at") WHERE checking = 'want';