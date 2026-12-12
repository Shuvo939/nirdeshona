CREATE TABLE "notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"kind" text DEFAULT 'general' NOT NULL,
	"title_bn" text NOT NULL,
	"title_en" text,
	"body_bn" text DEFAULT '' NOT NULL,
	"body_en" text DEFAULT '' NOT NULL,
	"link_url" text,
	"file_key" text,
	"pinned" boolean DEFAULT false NOT NULL,
	"banner" boolean DEFAULT false NOT NULL,
	"banner_until" date,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notices_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "special_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"month" smallint NOT NULL,
	"day" smallint NOT NULL,
	"year" integer,
	"title_bn" text NOT NULL,
	"title_en" text DEFAULT '' NOT NULL,
	"quote_bn" text DEFAULT '' NOT NULL,
	"quote_en" text DEFAULT '' NOT NULL,
	"quote_by" text DEFAULT '' NOT NULL,
	"link_url" text,
	"hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notices" ADD CONSTRAINT "notices_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notices_status_published_at_index" ON "notices" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "special_days_month_day_index" ON "special_days" USING btree ("month","day");--> statement-breakpoint
INSERT INTO "special_days" ("month", "day", "title_bn", "title_en", "quote_bn", "quote_en", "quote_by") VALUES
  (2, 21, 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস', 'Martyrs’ Day and International Mother Language Day', 'আমার ভাইয়ের রক্তে রাঙানো একুশে ফেব্রুয়ারি, আমি কি ভুলিতে পারি', 'Can I ever forget the twenty-first of February, red with my brother’s blood?', 'আবদুল গাফফার চৌধুরী'),
  (3, 26, 'মহান স্বাধীনতা ও জাতীয় দিবস', 'Independence and National Day', 'স্বাধীনতা তুমি রবিঠাকুরের অজর কবিতা, অবিনাশী গান।', 'Freedom, you are Tagore’s ageless poem, his undying song.', 'শামসুর রাহমান'),
  (4, 14, 'শুভ নববর্ষ — পহেলা বৈশাখ', 'Happy Bengali New Year — Pohela Boishakh', 'এসো হে বৈশাখ, এসো এসো', 'Come, O Boishakh, come.', 'রবীন্দ্রনাথ ঠাকুর'),
  (12, 14, 'শহীদ বুদ্ধিজীবী দিবস', 'Martyred Intellectuals Day', 'জাতির শ্রেষ্ঠ সন্তানদের গভীর শ্রদ্ধায় স্মরণ করি।', 'We remember the nation’s finest minds with deep respect.', ''),
  (12, 16, 'মহান বিজয় দিবস', 'Victory Day', 'এক সাগর রক্তের বিনিময়ে বাংলার স্বাধীনতা আনলে যারা, আমরা তোমাদের ভুলব না।', 'You who won Bangla’s freedom for an ocean of blood, we will not forget you.', 'গোবিন্দ হালদার');
