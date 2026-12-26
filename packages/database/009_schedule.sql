-- School wall time, minute precision. Half-open ranges permit adjacent sessions.
CREATE TABLE scheduled_lessons (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL,
  child integer NOT NULL,
  author integer NOT NULL,
  title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 120),
  room text NOT NULL CHECK(length(room)<=80),
  starts timestamp NOT NULL CHECK(starts >= '2000-01-01' AND starts < '2100-01-01'
    AND date_trunc('minute',starts)=starts),
  minutes integer NOT NULL CHECK(minutes BETWEEN 5 AND 180),
  slot tsrange GENERATED ALWAYS AS
    (tsrange(starts, starts + minutes * interval '1 minute','[)')) STORED,
  cancelled boolean NOT NULL DEFAULT false,
  mark text CHECK(mark IN ('present','absent','late','excused')),
  version integer NOT NULL DEFAULT 1 CHECK(version>0),
  FOREIGN KEY(author,school,child) REFERENCES membership(account,school,child),
  CHECK (starts + minutes * interval '1 minute' <= starts::date + interval '1 day'),
  CHECK (NOT cancelled OR mark IS NULL),
  -- Singleton ranges keep these concurrent conflict checks independent of extensions and RLS.
  EXCLUDE USING gist (int8range(school,school,'[]') WITH &&,
    int8range(child,child,'[]') WITH &&, slot WITH &&) WHERE (NOT cancelled),
  EXCLUDE USING gist (int8range(author,author,'[]') WITH &&, slot WITH &&) WHERE (NOT cancelled)
);
CREATE INDEX timetable_by_pupil ON scheduled_lessons(school,child,starts);
ALTER TABLE scheduled_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_lessons FORCE ROW LEVEL SECURITY;
CREATE POLICY schedule_scope ON scheduled_lessons AS RESTRICTIVE FOR ALL USING (
  EXISTS (
    SELECT 1 FROM membership m
    JOIN accounts a ON a.id=m.account AND a.school=m.school
    JOIN schools s ON s.id=m.school
    JOIN pupils p ON p.school=m.school AND p.child=m.child
    JOIN classes g ON g.school=p.school AND g.id=p.class_id
    WHERE m.account=nullif(current_setting('mm.account',true),'')::integer
      AND m.school=scheduled_lessons.school AND m.child=scheduled_lessons.child
      AND m.active AND a.active AND a.role IN ('teacher','expert','speech','psychologist','tutor','parent')
      AND NOT s.archived AND NOT p.archived AND NOT g.archived
  )
);
CREATE POLICY schedule_read ON scheduled_lessons FOR SELECT USING (true);
CREATE POLICY schedule_author ON scheduled_lessons FOR ALL USING (
  author=nullif(current_setting('mm.account',true),'')::integer
  AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=author AND a.role IN ('teacher','expert','speech','psychologist','tutor'))
);
GRANT SELECT, INSERT(school,child,author,title,room,starts,minutes),
  UPDATE(title,room,starts,minutes,cancelled,mark,version) ON scheduled_lessons TO @runtime;
