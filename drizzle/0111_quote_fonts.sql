CREATE TABLE "quote_fonts" (
	"id" text PRIMARY KEY NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text NOT NULL,
	"kind" text NOT NULL,
	"file_key" text NOT NULL,
	"maker" text NOT NULL,
	"licence" text NOT NULL,
	"proof" text NOT NULL,
	"line" integer DEFAULT 145 NOT NULL,
	"scale" integer DEFAULT 100 NOT NULL,
	"test" jsonb,
	"is_on" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
