CREATE TABLE "view_hits" (
	"item_type" text NOT NULL,
	"item_id" uuid NOT NULL,
	"visitor" text NOT NULL,
	"day" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "view_hits_item_type_item_id_visitor_day_pk" PRIMARY KEY("item_type","item_id","visitor","day")
);
--> statement-breakpoint
CREATE INDEX "view_hits_day_index" ON "view_hits" USING btree ("day");