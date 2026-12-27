CREATE TABLE "credit_charges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"key" text NOT NULL,
	"action" text NOT NULL,
	"amount" integer NOT NULL,
	"parts" jsonb NOT NULL,
	"status" text DEFAULT 'held' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "credit_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"seq" integer NOT NULL,
	"delta" integer NOT NULL,
	"balance" integer NOT NULL,
	"kind" text NOT NULL,
	"action" text,
	"ref" text,
	"charge_id" uuid,
	"grant_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credit_prices" (
	"action" text PRIMARY KEY NOT NULL,
	"credits" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "credit_grants" ADD COLUMN "period_key" text;--> statement-breakpoint
ALTER TABLE "credit_grants" ADD COLUMN "parked" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_grants" ADD COLUMN "alerted" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "credits" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "trial_credits" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "credits_now" integer;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "credits_now_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "credit_charges" ADD CONSTRAINT "credit_charges_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "credit_charges_key_idx" ON "credit_charges" USING btree ("user_id","key");--> statement-breakpoint
CREATE INDEX "credit_charges_held_idx" ON "credit_charges" USING btree ("created_at") WHERE status = 'held';--> statement-breakpoint
CREATE UNIQUE INDEX "credit_ledger_seq_idx" ON "credit_ledger" USING btree ("user_id","seq");--> statement-breakpoint
CREATE INDEX "credit_ledger_when_idx" ON "credit_ledger" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "credit_grants_period_idx" ON "credit_grants" USING btree ("user_id","period_key") WHERE period_key is not null;--> statement-breakpoint
UPDATE "plans" SET "credits" = 100 WHERE "slug" = 'free';--> statement-breakpoint
UPDATE "plans" SET "credits" = 1000, "trial_credits" = 200 WHERE "slug" LIKE 'pro-%';--> statement-breakpoint
-- Extra uses given per tool become AI credits of the same worth (there were none in production on 27 December 2026).
WITH moved AS (
  UPDATE "credit_grants" SET
    "remaining" = "remaining" * p.price, "amount" = "amount" * p.price, "feature" = 'ai', "source" = 'gift'
  FROM (VALUES ('ai.tutor', 4), ('ai.pdf', 4), ('ai.summary', 10), ('ai.quizmaker', 25), ('ai.coach', 7), ('ai.writing', 5)) AS p(feature, price)
  WHERE "credit_grants"."feature" = p.feature AND "remaining" > 0
  RETURNING "credit_grants"."id", "user_id", "remaining", "created_at"
)
INSERT INTO "credit_ledger" ("user_id", "seq", "delta", "balance", "kind", "grant_id")
SELECT "user_id", row_number() OVER w, "remaining", sum("remaining") OVER w, 'gift', "id" FROM moved
WINDOW w AS (PARTITION BY "user_id" ORDER BY "created_at", "id");
