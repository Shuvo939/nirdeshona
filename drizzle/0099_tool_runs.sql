CREATE TABLE "own_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"front" text NOT NULL,
	"back" text NOT NULL,
	"source" text DEFAULT 'self' NOT NULL,
	"front_hash" text NOT NULL,
	"box" smallint DEFAULT 1 NOT NULL,
	"due_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reps" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"trashed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tool_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"tool" text NOT NULL,
	"title" text NOT NULL,
	"input" jsonb NOT NULL,
	"result" jsonb NOT NULL,
	"score" real,
	"max" real,
	"parent_id" uuid,
	"share_key" text,
	"helpful" boolean,
	"trashed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tool_runs_shareKey_unique" UNIQUE("share_key")
);
--> statement-breakpoint
ALTER TABLE "own_cards" ADD CONSTRAINT "own_cards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tool_runs" ADD CONSTRAINT "tool_runs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "own_cards_user_id_front_hash_index" ON "own_cards" USING btree ("user_id","front_hash");--> statement-breakpoint
CREATE INDEX "own_cards_user_id_due_at_index" ON "own_cards" USING btree ("user_id","due_at");--> statement-breakpoint
CREATE INDEX "own_cards_trashed_at_index" ON "own_cards" USING btree ("trashed_at");--> statement-breakpoint
CREATE INDEX "tool_runs_user_id_tool_created_at_index" ON "tool_runs" USING btree ("user_id","tool","created_at");--> statement-breakpoint
CREATE INDEX "tool_runs_trashed_at_index" ON "tool_runs" USING btree ("trashed_at");