ALTER TABLE "credit_charges" ADD COLUMN "why" text;--> statement-breakpoint
ALTER TABLE "credit_choices" ADD COLUMN "times" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_choices" ADD COLUMN "times_up_to" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_choices" ADD COLUMN "day_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "credit_choices" ADD COLUMN "day_up_to" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD COLUMN "why" text;