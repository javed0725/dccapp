-- Additive only. Do not infer codes or rewrite existing student registrations.
ALTER TABLE batches ADD COLUMN IF NOT EXISTS class_code text;
CREATE UNIQUE INDEX IF NOT EXISTS batches_class_code_unique ON batches (class_code);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'batches_class_code_format' AND conrelid = 'batches'::regclass) THEN
    ALTER TABLE batches ADD CONSTRAINT batches_class_code_format
      CHECK (class_code IS NULL OR class_code ~ '^[0-9]{4}$');
  END IF;
END $$;
