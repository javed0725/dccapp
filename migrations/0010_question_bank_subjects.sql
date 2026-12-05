CREATE TABLE "question_bank_subjects" (
	"id" serial PRIMARY KEY NOT NULL,
	"batch_id" integer NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_visible" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "question_bank_subjects" ADD CONSTRAINT "question_bank_subjects_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "question_bank_subjects_batch_name_unique" ON "question_bank_subjects" USING btree ("batch_id",lower("name"));--> statement-breakpoint
CREATE INDEX "question_bank_subjects_batch_order_idx" ON "question_bank_subjects" USING btree ("batch_id","sort_order");--> statement-breakpoint
WITH legacy_subjects AS (
	SELECT batch_id, trim(name) AS name
	FROM subject_master_list
	WHERE batch_id IS NOT NULL
	UNION ALL
	SELECT batch_id, trim(subject) AS name
	FROM results
	UNION ALL
	SELECT batch_id, trim(subject) AS name
	FROM question_bank_items
),
unique_subjects AS (
	SELECT DISTINCT ON (batch_id, lower(name)) batch_id, name
	FROM legacy_subjects
	WHERE name <> ''
	ORDER BY batch_id, lower(name), name
),
ordered_subjects AS (
	SELECT
		batch_id,
		name,
		(row_number() OVER (PARTITION BY batch_id ORDER BY lower(name), name) - 1)::integer AS sort_order
	FROM unique_subjects
)
INSERT INTO "question_bank_subjects" ("batch_id", "name", "sort_order", "is_visible")
SELECT batch_id, name, sort_order, true
FROM ordered_subjects;