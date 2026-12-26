-- PostgreSQL generated the original name based on other checks present in 014.
DO $$
DECLARE old_check name;
BEGIN
  SELECT c.conname INTO STRICT old_check
  FROM pg_constraint c JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=ANY(c.conkey)
  WHERE c.conrelid='entries'::regclass AND c.contype='c' AND a.attname='lesson'
    AND pg_get_constraintdef(c.oid) LIKE '%harvest%';
  EXECUTE format('ALTER TABLE entries DROP CONSTRAINT %I',old_check);
END $$;
ALTER TABLE entries ADD CONSTRAINT entries_lesson_check
  CHECK(lesson IS NULL OR (lesson IN ('harvest','shapes','habitats','letters','counting')
    AND kind IN ('school','task','result')));
ALTER TABLE school_closures ADD COLUMN announced timestamptz NOT NULL DEFAULT now();
