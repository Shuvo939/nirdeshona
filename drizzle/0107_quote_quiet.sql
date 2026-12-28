ALTER TABLE "quote_authors" ADD COLUMN "quiet" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "quote_authors" SET "quiet" = true WHERE "slug" IN ('nelson-mandela', 'lalon');
