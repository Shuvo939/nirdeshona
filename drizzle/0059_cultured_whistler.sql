ALTER TABLE "special_days" ADD COLUMN "quote_by_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "special_days" SET "quote_by_en" = 'Abdul Gaffar Choudhury' WHERE "quote_by" = 'আবদুল গাফফার চৌধুরী' AND "quote_by_en" = '';--> statement-breakpoint
UPDATE "special_days" SET "quote_by_en" = 'Shamsur Rahman' WHERE "quote_by" = 'শামসুর রাহমান' AND "quote_by_en" = '';--> statement-breakpoint
UPDATE "special_days" SET "quote_by_en" = 'Rabindranath Tagore' WHERE "quote_by" = 'রবীন্দ্রনাথ ঠাকুর' AND "quote_by_en" = '';--> statement-breakpoint
UPDATE "special_days" SET "quote_by_en" = 'Gobinda Haldar' WHERE "quote_by" = 'গোবিন্দ হালদার' AND "quote_by_en" = '';
