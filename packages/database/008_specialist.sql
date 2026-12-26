-- Personal working notes are deliberately separate from the shared diary.
CREATE TABLE specialist_notes (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL,
  child integer NOT NULL,
  author integer NOT NULL,
  discipline text NOT NULL CHECK (discipline IN ('expert','speech','psychologist','tutor')),
  skill text NOT NULL CHECK (length(skill) BETWEEN 1 AND 50),
  exercise text NOT NULL CHECK (length(exercise) BETWEEN 1 AND 50),
  level text NOT NULL CHECK (level IN ('together','hint','solo')),
  note text NOT NULL CHECK (length(btrim(note)) BETWEEN 1 AND 900),
  created timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY (author,school,child) REFERENCES membership(account,school,child)
);
CREATE INDEX specialist_history ON specialist_notes(author,school,child,id DESC);
ALTER TABLE specialist_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE specialist_notes FORCE ROW LEVEL SECURITY;
-- USING is also the INSERT check for this ALL policy.
CREATE POLICY personal_work ON specialist_notes FOR ALL USING (
  author=nullif(current_setting('mm.account',true),'')::integer
  AND EXISTS (
    SELECT 1 FROM membership m
    JOIN accounts a ON a.id=m.account AND a.school=m.school
    JOIN schools s ON s.id=m.school
    JOIN pupils p ON p.school=m.school AND p.child=m.child
    JOIN classes g ON g.school=p.school AND g.id=p.class_id
    WHERE m.account=specialist_notes.author
      AND m.school=specialist_notes.school AND m.child=specialist_notes.child
      AND a.role=specialist_notes.discipline AND a.active AND m.active
      AND NOT s.archived AND NOT p.archived AND NOT g.archived
  )
);
GRANT SELECT,INSERT ON specialist_notes TO @runtime;
