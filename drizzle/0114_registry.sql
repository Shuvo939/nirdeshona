CREATE TABLE "content_changes" (
	"kind" text NOT NULL,
	"ref" text NOT NULL,
	"n" integer DEFAULT 1 NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_changes_kind_ref_pk" PRIMARY KEY("kind","ref")
);
--> statement-breakpoint
CREATE TABLE "content_index" (
	"kind" text NOT NULL,
	"ref" text NOT NULL,
	"locale" text NOT NULL,
	"alone" boolean DEFAULT false NOT NULL,
	"access" text NOT NULL,
	"title" text NOT NULL,
	"sub" text,
	"body" text DEFAULT '' NOT NULL,
	"path" text NOT NULL,
	"level" text,
	"subject" text,
	"chapter" text,
	"topics" text[] DEFAULT '{}' NOT NULL,
	"by_member" boolean DEFAULT false NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"hash" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_index_kind_ref_locale_pk" PRIMARY KEY("kind","ref","locale")
);
--> statement-breakpoint
CREATE TABLE "content_sync" (
	"kind" text PRIMARY KEY NOT NULL,
	"source" integer DEFAULT 0 NOT NULL,
	"known" integer DEFAULT 0 NOT NULL,
	"fixed" integer DEFAULT 0 NOT NULL,
	"problem" text,
	"matched_at" timestamp with time zone,
	"changed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "content_index_level_subject_index" ON "content_index" USING btree ("level","subject");--> statement-breakpoint
CREATE INDEX "content_index_topics_index" ON "content_index" USING gin ("topics");--> statement-breakpoint
-- Whatever writes to these tables, the change is noted; lib/registry reads the note and matches that one thing.
-- Only the columns people read are watched, so a view or a like notes nothing. Guarded by lib/registry/registry.db.test.ts.
CREATE FUNCTION content_changed() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r text;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD.id::text; ELSE r := NEW.id::text; END IF;
  INSERT INTO content_changes (kind, ref) VALUES (TG_ARGV[0], r)
  ON CONFLICT (kind, ref) DO UPDATE SET n = content_changes.n + 1, at = now();
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title", "excerpt", "body", "slug", "status", "locale", "section_id", "category_id", "published_at", "trashed_at" ON "articles" FOR EACH ROW EXECUTE FUNCTION content_changed('article');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "name_bn", "name_en", "description_bn", "description_en", "slug", "is_active", "section_id" ON "categories" FOR EACH ROW EXECUTE FUNCTION content_changed('category');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title", "description", "slug", "status", "mode", "locale", "level_id", "subject_id", "chapter_id", "duration_minutes", "starts_at", "ends_at", "result_publish_at", "pass_marks", "negative_per_wrong", "max_attempts", "custom", "guest_access", "competition", "slotted", "join_code", "institution_id" ON "exams" FOR EACH ROW EXECUTE FUNCTION content_changed('exam');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title", "subtitle", "description", "outcomes", "slug", "status", "locale", "level_id", "subject_id", "category", "access", "price_bdt" ON "courses" FOR EACH ROW EXECUTE FUNCTION content_changed('course');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title", "body", "kind", "course_id", "module_id", "minutes", "preview", "pro", "builtin_key" ON "course_lessons" FOR EACH ROW EXECUTE FUNCTION content_changed('lesson');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "name_bn", "name_en", "hidden", "parent_id", "subject_id" ON "chapters" FOR EACH ROW EXECUTE FUNCTION content_changed('chapter');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title_bn", "title_en", "description_bn", "description_en", "category_id", "status", "trashed_at" ON "documents" FOR EACH ROW EXECUTE FUNCTION content_changed('document');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "text", "author", "author_id", "source", "meaning", "tags", "category_id", "locale", "status", "trashed_at" ON "quotes" FOR EACH ROW EXECUTE FUNCTION content_changed('quote');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "name_bn", "name_en", "bio_bn", "bio_en", "slug", "merged_into" ON "quote_authors" FOR EACH ROW EXECUTE FUNCTION content_changed('quote-author');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "name_bn", "name_en", "description_bn", "description_en", "rules_bn", "rules_en", "slug", "active" ON "forum_groups" FOR EACH ROW EXECUTE FUNCTION content_changed('group');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "body", "tags", "status", "anonymous", "group_id", "locale", "deleted_at", "kind" ON "forum_threads" FOR EACH ROW EXECUTE FUNCTION content_changed('post');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title_bn", "title_en", "organization", "summary", "posts", "eligibility", "fee", "slug", "status", "level_id", "apply_from", "apply_until", "exam_date", "exam_note" ON "circulars" FOR EACH ROW EXECUTE FUNCTION content_changed('circular');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title_bn", "title_en", "body_bn", "body_en", "slug", "status" ON "notices" FOR EACH ROW EXECUTE FUNCTION content_changed('notice');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title_bn", "title_en", "intro_bn", "intro_en", "slug", "status", "closes_on" ON "surveys" FOR EACH ROW EXECUTE FUNCTION content_changed('survey');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title_bn", "title_en", "summary_bn", "summary_en", "slug", "status", "apply_until" ON "openings" FOR EACH ROW EXECUTE FUNCTION content_changed('opening');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title", "summary", "body", "keywords", "slug", "status", "topic", "locale" ON "help_articles" FOR EACH ROW EXECUTE FUNCTION content_changed('help');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title_bn", "title_en", "month", "day", "year", "link_url", "hidden" ON "special_days" FOR EACH ROW EXECUTE FUNCTION content_changed('day');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "name_bn", "name_en", "description_bn", "description_en", "price_bdt", "interval", "interval_count", "active" ON "plans" FOR EACH ROW EXECUTE FUNCTION content_changed('plan');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "name_bn", "name_en", "text_bn", "text_en", "slug", "price_bdt", "active" ON "packages" FOR EACH ROW EXECUTE FUNCTION content_changed('package');
--> statement-breakpoint
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "name_bn", "name_en", "credits", "price_bdt", "active" ON "credit_packs" FOR EACH ROW EXECUTE FUNCTION content_changed('credit-pack');
