ALTER TYPE "public"."report_target" ADD VALUE 'code';--> statement-breakpoint
CREATE TABLE "ict_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"blocked_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "ict_shares" ADD CONSTRAINT "ict_shares_project_id_ict_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."ict_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ict_shares_open" ON "ict_shares" USING btree ("project_id") WHERE "ict_shares"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "ict_shares_project_id_index" ON "ict_shares" USING btree ("project_id");