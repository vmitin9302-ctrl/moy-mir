-- Existing individual lessons become single-member, single-occurrence series.
ALTER TABLE scheduled_lessons
  ADD COLUMN series uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN ordinal integer NOT NULL DEFAULT 1,
  ADD COLUMN repetitions integer NOT NULL DEFAULT 1 CHECK(repetitions BETWEEN 1 AND 16),
  ADD COLUMN weeks integer NOT NULL DEFAULT 1 CHECK(weeks IN (1,2)),
  ADD COLUMN group_size integer NOT NULL DEFAULT 1 CHECK(group_size BETWEEN 1 AND 40),
  ADD COLUMN lead_row boolean NOT NULL DEFAULT true,
  ADD COLUMN subject text NOT NULL DEFAULT '' CHECK(length(subject)<=80),
  ADD COLUMN grade text CHECK(grade IN ('2','3','4','5','mastered','support','practice')),
  ADD COLUMN feedback text NOT NULL DEFAULT '' CHECK(length(feedback)<=500),
  ADD CHECK(ordinal BETWEEN 1 AND repetitions),
  ADD CHECK((grade IS NULL AND feedback='') OR
            (NOT cancelled AND coalesce(mark,'') NOT IN ('absent','excused'))),
  ADD UNIQUE(series,ordinal,child);

-- Replace the two unnamed exclusions from 009. Each participant reserves a pupil
-- slot. Exactly one representative per occurrence reserves the instructor's slot.
DO $migration$
DECLARE old record;
BEGIN
  FOR old IN SELECT conname FROM pg_constraint
             WHERE conrelid='scheduled_lessons'::regclass AND contype='x'
               AND (SELECT attnum FROM pg_attribute WHERE attrelid='scheduled_lessons'::regclass
                    AND attname='slot')=ANY(conkey)
  LOOP
    EXECUTE format('ALTER TABLE scheduled_lessons DROP CONSTRAINT %I',old.conname);
  END LOOP;
END $migration$;
CREATE UNIQUE INDEX one_lead ON scheduled_lessons(series,ordinal) WHERE lead_row;
ALTER TABLE scheduled_lessons
  ADD CONSTRAINT pupil_slot EXCLUDE USING gist (int8range(school,school,'[]') WITH &&,
    int8range(child,child,'[]') WITH &&, slot WITH &&) WHERE (NOT cancelled) DEFERRABLE,
  ADD CONSTRAINT author_slot EXCLUDE USING gist (int8range(author,author,'[]') WITH &&,
    slot WITH &&) WHERE (lead_row AND NOT cancelled) DEFERRABLE;

GRANT INSERT(series,ordinal,repetitions,weeks,group_size,lead_row,subject),
      UPDATE(subject,grade,feedback) ON scheduled_lessons TO @runtime;
