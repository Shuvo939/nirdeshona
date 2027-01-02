-- Search by meaning (lib/meaning) needs pgvector. Neon and CI have it; a laptop whose Postgres doesn't goes without
-- these two tables and searches by words (docs/SETUP.md says how to add them later).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
    RAISE NOTICE 'pgvector is not installed: search by meaning is left out';
    RETURN;
  END IF;
  CREATE EXTENSION IF NOT EXISTS vector;
  CREATE TABLE "embeddings" (
    "kind" text NOT NULL,
    "ref" text NOT NULL,
    "locale" text NOT NULL,
    "model" text NOT NULL,
    "seen" text NOT NULL,
    "content_hash" text NOT NULL,
    "short" boolean DEFAULT false NOT NULL,
    "v" vector(1024) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "embeddings_kind_ref_locale_model_pk" PRIMARY KEY("kind","ref","locale","model"),
    CONSTRAINT "embeddings_content_fk" FOREIGN KEY ("kind","ref","locale") REFERENCES "public"."content_index"("kind","ref","locale") ON DELETE cascade
  );
  CREATE TABLE "question_vectors" (
    "question_id" uuid PRIMARY KEY NOT NULL,
    "model" text NOT NULL,
    "content_hash" text NOT NULL,
    "v" vector(1024) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "question_vectors_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade
  );
  CREATE INDEX "question_vectors_updated_at_index" ON "question_vectors" USING btree ("updated_at");
END $$;
