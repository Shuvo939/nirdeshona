CREATE TABLE "disha_shards" (
	"hash" text PRIMARY KEY NOT NULL,
	"grp" text NOT NULL,
	"chapter" text,
	"n" integer NOT NULL,
	"bytes" integer NOT NULL,
	"body" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "level" text;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "subject" text;--> statement-breakpoint
ALTER TABLE "sathi_answers" ADD COLUMN "chapter" text;--> statement-breakpoint
ALTER TABLE "content_index" ADD COLUMN "shard" text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX "disha_shards_grp_index" ON "disha_shards" USING btree ("grp");--> statement-breakpoint
CREATE INDEX "content_index_shard_index" ON "content_index" USING btree ("shard");--> statement-breakpoint
-- A kept answer is noted when what it says or who may have it changes; how often it is used changes nothing.
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "locale", "question", "keywords", "answers", "source", "status", "aliases", "first", "human", "expires_at", "keys", "checked", "forms", "rule", "sources", "access", "level", "subject", "chapter", "trashed_at" ON "sathi_answers" FOR EACH ROW EXECUTE FUNCTION content_changed('learned');
