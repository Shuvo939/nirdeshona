CREATE TABLE "writing_checks" (
	"key" text PRIMARY KEY NOT NULL,
	"checks" jsonb NOT NULL,
	"sample" text DEFAULT '' NOT NULL,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"used_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "writing_checks_used_at_index" ON "writing_checks" USING btree ("used_at");