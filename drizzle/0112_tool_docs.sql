CREATE TABLE "tool_docs" (
	"user_id" text NOT NULL,
	"tool" text NOT NULL,
	"doc_id" text NOT NULL,
	"data" jsonb,
	"edited_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tool_docs_user_id_tool_doc_id_pk" PRIMARY KEY("user_id","tool","doc_id")
);
--> statement-breakpoint
ALTER TABLE "tool_docs" ADD CONSTRAINT "tool_docs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;