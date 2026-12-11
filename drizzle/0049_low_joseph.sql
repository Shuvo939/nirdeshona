CREATE TABLE "page_layouts" (
	"key" text PRIMARY KEY NOT NULL,
	"blocks" jsonb NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "page_layouts" ADD CONSTRAINT "page_layouts_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;