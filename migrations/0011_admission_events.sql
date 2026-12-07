-- Additive only: preserve existing students and all unrelated external tables.
-- Intentionally no backfill: Recent Admissions starts empty at installation.
CREATE TABLE IF NOT EXISTS "dcc_admission_events" (
  "id" serial PRIMARY KEY,
  "student_id" integer REFERENCES "students"("id") ON DELETE SET NULL,
  "student_name" text NOT NULL,
  "student_custom_id" text,
  "batch_name" text NOT NULL,
  "kind" text NOT NULL CHECK ("kind" IN ('admission', 'readmission')),
  "admitted_at" timestamptz NOT NULL DEFAULT now(),
  "admitted_by_name" text NOT NULL,
  "recorded_by_user_id" integer REFERENCES "users"("id") ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS "dcc_admission_events_recent_idx"
  ON "dcc_admission_events" ("admitted_at", "id");
