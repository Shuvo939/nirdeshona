CREATE TYPE "public"."thread_kind" AS ENUM('question', 'post');--> statement-breakpoint
CREATE TYPE "public"."thread_status" AS ENUM('open', 'closed', 'hidden', 'deleted');--> statement-breakpoint
CREATE TABLE "forum_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"anonymous" boolean DEFAULT false NOT NULL,
	"body" text NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'visible' NOT NULL,
	"edited_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "forum_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text NOT NULL,
	"description_bn" text,
	"description_en" text,
	"rules_bn" text,
	"rules_en" text,
	"icon" text,
	"cover" text,
	"category" text DEFAULT 'general' NOT NULL,
	"member_count" integer DEFAULT 0 NOT NULL,
	"post_count" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "forum_groups_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "forum_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "thread_kind" NOT NULL,
	"group_id" uuid,
	"author_id" text NOT NULL,
	"anonymous" boolean DEFAULT false NOT NULL,
	"title" text,
	"body" text DEFAULT '' NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"locale" text DEFAULT 'bn' NOT NULL,
	"status" "thread_status" DEFAULT 'open' NOT NULL,
	"pinned" boolean DEFAULT false NOT NULL,
	"faq" boolean DEFAULT false NOT NULL,
	"accepted_answer_id" uuid,
	"answer_count" integer DEFAULT 0 NOT NULL,
	"comment_count" integer DEFAULT 0 NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"view_count" integer DEFAULT 0 NOT NULL,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	"edited_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "forum_votes" (
	"user_id" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"value" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "forum_votes_user_id_target_type_target_id_pk" PRIMARY KEY("user_id","target_type","target_id")
);
--> statement-breakpoint
CREATE TABLE "group_members" (
	"group_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"banned" boolean DEFAULT false NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "group_members_group_id_user_id_pk" PRIMARY KEY("group_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "thread_follows" (
	"thread_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "thread_follows_thread_id_user_id_pk" PRIMARY KEY("thread_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "comments" DROP CONSTRAINT "comments_one_target";--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "thread_id" uuid;--> statement-breakpoint
ALTER TABLE "forum_answers" ADD CONSTRAINT "forum_answers_thread_id_forum_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."forum_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_answers" ADD CONSTRAINT "forum_answers_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_groups" ADD CONSTRAINT "forum_groups_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_threads" ADD CONSTRAINT "forum_threads_group_id_forum_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."forum_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_threads" ADD CONSTRAINT "forum_threads_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forum_votes" ADD CONSTRAINT "forum_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_members" ADD CONSTRAINT "group_members_group_id_forum_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."forum_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_members" ADD CONSTRAINT "group_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thread_follows" ADD CONSTRAINT "thread_follows_thread_id_forum_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."forum_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thread_follows" ADD CONSTRAINT "thread_follows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "forum_answers_thread_id_status_score_index" ON "forum_answers" USING btree ("thread_id","status","score");--> statement-breakpoint
CREATE INDEX "forum_answers_author_id_created_at_index" ON "forum_answers" USING btree ("author_id","created_at");--> statement-breakpoint
CREATE INDEX "forum_groups_active_sort_index" ON "forum_groups" USING btree ("active","sort");--> statement-breakpoint
CREATE INDEX "forum_threads_kind_status_last_activity_at_index" ON "forum_threads" USING btree ("kind","status","last_activity_at");--> statement-breakpoint
CREATE INDEX "forum_threads_group_id_status_created_at_index" ON "forum_threads" USING btree ("group_id","status","created_at");--> statement-breakpoint
CREATE INDEX "forum_threads_author_id_created_at_index" ON "forum_threads" USING btree ("author_id","created_at");--> statement-breakpoint
CREATE INDEX "forum_threads_faq_idx" ON "forum_threads" USING btree ("faq") WHERE "forum_threads"."faq";--> statement-breakpoint
CREATE INDEX "forum_threads_search_idx" ON "forum_threads" USING gin (to_tsvector('simple', coalesce("title", '') || ' ' || "body"));--> statement-breakpoint
CREATE INDEX "forum_votes_target_type_target_id_index" ON "forum_votes" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "group_members_user_id_index" ON "group_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "thread_follows_user_id_index" ON "thread_follows" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_thread_id_forum_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."forum_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_thread_id_created_at_index" ON "comments" USING btree ("thread_id","created_at");--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_one_target" CHECK (num_nonnulls("comments"."article_id", "comments"."lesson_id", "comments"."thread_id") = 1);--> statement-breakpoint
INSERT INTO "forum_groups" ("slug", "name_bn", "name_en", "description_bn", "description_en", "rules_bn", "rules_en", "icon", "category", "sort") VALUES
  ('ssc-general', 'এসএসসি — সবার জন্য', 'SSC — everyone', 'এসএসসি পরীক্ষার্থীদের খোলা আলোচনা — রুটিন, প্রস্তুতি আর পরামর্শ।', 'Open talk for SSC candidates — routines, preparation and advice.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'school', 'ssc', 10),
  ('ssc-science', 'এসএসসি বিজ্ঞান', 'SSC Science', 'এসএসসি পরীক্ষার্থীদের জন্য — বিজ্ঞান বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For SSC candidates — science lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'school', 'ssc', 20),
  ('ssc-arts', 'এসএসসি মানবিক', 'SSC Arts', 'এসএসসি পরীক্ষার্থীদের জন্য — মানবিক বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For SSC candidates — arts lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'school', 'ssc', 30),
  ('ssc-commerce', 'এসএসসি ব্যবসায় শিক্ষা', 'SSC Commerce', 'এসএসসি পরীক্ষার্থীদের জন্য — ব্যবসায় শিক্ষা বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For SSC candidates — commerce lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'school', 'ssc', 40),
  ('hsc-general', 'এইচএসসি — সবার জন্য', 'HSC — everyone', 'এইচএসসি পরীক্ষার্থীদের খোলা আলোচনা — রুটিন, প্রস্তুতি আর পরামর্শ।', 'Open talk for HSC candidates — routines, preparation and advice.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'graduation-cap', 'hsc', 50),
  ('hsc-science', 'এইচএসসি বিজ্ঞান', 'HSC Science', 'এইচএসসি পরীক্ষার্থীদের জন্য — বিজ্ঞান বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For HSC candidates — science lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'graduation-cap', 'hsc', 60),
  ('hsc-arts', 'এইচএসসি মানবিক', 'HSC Arts', 'এইচএসসি পরীক্ষার্থীদের জন্য — মানবিক বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For HSC candidates — arts lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'graduation-cap', 'hsc', 70),
  ('hsc-commerce', 'এইচএসসি ব্যবসায় শিক্ষা', 'HSC Commerce', 'এইচএসসি পরীক্ষার্থীদের জন্য — ব্যবসায় শিক্ষা বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For HSC candidates — commerce lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'graduation-cap', 'hsc', 80),
  ('admission-general', 'ভর্তি — সবার জন্য', 'Admission — everyone', 'ভর্তি পরীক্ষার্থীদের খোলা আলোচনা — রুটিন, প্রস্তুতি আর পরামর্শ।', 'Open talk for Admission candidates — routines, preparation and advice.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'university', 'admission', 90),
  ('admission-science', 'ভর্তি বিজ্ঞান', 'Admission Science', 'ভর্তি পরীক্ষার্থীদের জন্য — বিজ্ঞান বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For Admission candidates — science lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'university', 'admission', 100),
  ('admission-arts', 'ভর্তি মানবিক', 'Admission Arts', 'ভর্তি পরীক্ষার্থীদের জন্য — মানবিক বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For Admission candidates — arts lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'university', 'admission', 110),
  ('admission-commerce', 'ভর্তি ব্যবসায় শিক্ষা', 'Admission Commerce', 'ভর্তি পরীক্ষার্থীদের জন্য — ব্যবসায় শিক্ষা বিভাগের পড়া, সাজেশন আর প্রশ্নের আলোচনা।', 'For Admission candidates — commerce lessons, tips and questions.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'university', 'admission', 120),
  ('jobs', 'বিসিএস ও চাকরি প্রস্তুতি', 'BCS & job preparation', 'বিসিএস, ব্যাংক, শিক্ষক নিবন্ধন আর সরকারি চাকরির প্রস্তুতি নিয়ে আলোচনা।', 'BCS, bank, teacher registration and government job preparation.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'briefcase', 'job', 200),
  ('general-chat', 'সাধারণ আড্ডা', 'General chat', 'পড়ার ফাঁকে গল্প, অভিজ্ঞতা আর একে অপরকে উৎসাহ।', 'Chat between study sessions — stories, experience and encouragement.', E'১. সবার প্রতি সম্মান রাখুন — গালি বা ব্যক্তিগত আক্রমণ নয়।
২. পড়াশোনা আর প্রস্তুতির বিষয়ে থাকুন।
৩. ফোন নম্বর বা ব্যক্তিগত তথ্য শেয়ার করবেন না।
৪. প্রশ্নফাঁস, নকল বা অবৈধ কিছু নয়।
৫. স্প্যাম বা বিজ্ঞাপন নয়; ভুল কিছু দেখলে রিপোর্ট করুন।', E'1. Be respectful — no abuse or personal attacks.
2. Stay on study and exam preparation.
3. Don''t share phone numbers or personal details.
4. No leaked questions, cheating or anything illegal.
5. No spam or ads; report anything wrong.', 'message-circle', 'general', 210)
ON CONFLICT ("slug") DO NOTHING;
