ALTER TABLE entries ADD COLUMN lesson text
  CHECK(lesson IS NULL OR (lesson IN ('harvest','shapes','habitats') AND kind IN ('school','task','result')));
