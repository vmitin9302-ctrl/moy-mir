-- Preserve the choices actually assigned to a pupil, independent of later preferences.
-- NULL on older rows means the specialist had no such controls.
ALTER TABLE exercise_plans
  ADD COLUMN assistance text CHECK (assistance IN ('solo','visual','model','together')),
  ADD COLUMN response text CHECK (response IN ('free','point','gaze','card','gesture','speech')),
  ADD COLUMN pace text CHECK (pace IN ('usual','step','pause')),
  ADD CONSTRAINT complete_practice_choices CHECK (
    num_nonnulls(assistance,response,pace) IN (0,3)
  );

-- Older observations labelled "hint" may include a demonstration.
-- Keep this historical value distinct from the new, explicit choices.
ALTER TABLE specialist_notes DROP CONSTRAINT specialist_notes_level_check;
ALTER TABLE specialist_notes ADD CONSTRAINT specialist_notes_level_check
  CHECK (level IN ('together','hint','solo','visual','model'));
