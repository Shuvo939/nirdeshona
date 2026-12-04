CREATE TABLE "comment_reactions" (
	"comment_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"kind" "reaction_kind" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comment_reactions_comment_id_user_id_pk" PRIMARY KEY("comment_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "comment_reports" (
	"comment_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"reason" text NOT NULL,
	"note" text,
	"resolved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comment_reports_comment_id_user_id_pk" PRIMARY KEY("comment_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "comment_translations" (
	"comment_id" uuid NOT NULL,
	"locale" text NOT NULL,
	"body" text NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comment_translations_comment_id_locale_pk" PRIMARY KEY("comment_id","locale")
);
--> statement-breakpoint
DROP INDEX "comments_user_id_index";--> statement-breakpoint
ALTER TABLE "comments" ALTER COLUMN "article_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "lesson_id" uuid;--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "mention_user_id" text;--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "locale" text DEFAULT 'bn' NOT NULL;--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "edited_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "comment_reactions" ADD CONSTRAINT "comment_reactions_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_reactions" ADD CONSTRAINT "comment_reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_reports" ADD CONSTRAINT "comment_reports_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_reports" ADD CONSTRAINT "comment_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_translations" ADD CONSTRAINT "comment_translations_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comment_reactions_comment_id_kind_index" ON "comment_reactions" USING btree ("comment_id","kind");--> statement-breakpoint
CREATE INDEX "comment_reports_resolved_created_at_index" ON "comment_reports" USING btree ("resolved","created_at");--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_lesson_id_course_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."course_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_mention_user_id_users_id_fk" FOREIGN KEY ("mention_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_lesson_id_created_at_index" ON "comments" USING btree ("lesson_id","created_at");--> statement-breakpoint
CREATE INDEX "comments_user_id_created_at_index" ON "comments" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_one_target" CHECK (num_nonnulls("comments"."article_id", "comments"."lesson_id") = 1);--> statement-breakpoint
-- Existing comments were written in their article's language; edits so far were marked by updated_at.
UPDATE "comments" c SET "locale" = a."locale" FROM "articles" a WHERE a."id" = c."article_id";--> statement-breakpoint
UPDATE "comments" SET "edited_at" = "updated_at" WHERE "updated_at" - "created_at" > interval '1 second';
