ALTER TABLE schools ADD COLUMN archived boolean NOT NULL DEFAULT false;
ALTER TABLE membership ADD COLUMN active boolean NOT NULL DEFAULT true;
ALTER TABLE accounts DROP CONSTRAINT accounts_role_check;
ALTER TABLE accounts ADD CONSTRAINT accounts_role_check
  CHECK (role IN ('teacher','parent','expert','director','admin'));

CREATE TABLE classes (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL REFERENCES schools,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  archived boolean NOT NULL DEFAULT false,
  UNIQUE(school,id),
  UNIQUE(school,name)
);
INSERT INTO classes(school,name) SELECT id,'1 А' FROM schools ORDER BY id;

ALTER TABLE pupils ADD COLUMN name text,
  ADD COLUMN class_id integer,
  ADD COLUMN archived boolean NOT NULL DEFAULT false,
  ADD FOREIGN KEY(school,class_id) REFERENCES classes(school,id);
UPDATE pupils p SET class_id=g.id,
  name=CASE p.child WHEN 0 THEN 'Аня' WHEN 1 THEN 'Миша' ELSE 'Ученик ' || (p.child::bigint+1) END
  FROM classes g WHERE p.school=g.school;
ALTER TABLE pupils ALTER COLUMN name SET NOT NULL,
  ALTER COLUMN class_id SET NOT NULL,
  ADD CHECK(length(btrim(name)) BETWEEN 1 AND 100);
CREATE INDEX pupils_by_class ON pupils(school,class_id);
CREATE INDEX accounts_by_school ON accounts(school,role);
CREATE INDEX membership_by_pupil ON membership(school,child) WHERE active;

-- This additional filter applies to both reads and writes, including future policies.
CREATE POLICY active_scope ON entries AS RESTRICTIVE FOR ALL USING (
  EXISTS (
    SELECT 1 FROM membership m
    JOIN accounts a ON a.id=m.account AND a.school=m.school
    JOIN schools s ON s.id=m.school
    JOIN pupils p ON p.school=m.school AND p.child=m.child
    JOIN classes g ON g.school=p.school AND g.id=p.class_id
    WHERE m.account=nullif(current_setting('mm.account',true),'')::integer
      AND m.school=entries.school AND m.child=entries.child
      AND m.active AND a.active AND a.role IN ('teacher','parent','expert')
      AND NOT s.archived AND NOT p.archived AND NOT g.archived
  )
);
ALTER POLICY write_own ON entries WITH CHECK (
  author=nullif(current_setting('mm.account',true),'')::integer AND
  EXISTS (SELECT 1 FROM accounts a WHERE a.id=author AND a.active AND a.school=entries.school AND (
    (a.role='teacher' AND kind IN ('school','task','note','reply')) OR
    (a.role='parent' AND kind IN ('reply','result')) OR
    (a.role='expert' AND kind IN ('tip','reply'))
  ))
);

GRANT INSERT(name),UPDATE(name,archived) ON schools TO @runtime;
GRANT SELECT,INSERT(school,name),UPDATE(name,archived) ON classes TO @runtime;
GRANT INSERT(school,child,name,class_id),UPDATE(name,class_id,archived) ON pupils TO @runtime;
GRANT INSERT(login,school,role),UPDATE(active) ON accounts TO @runtime;
GRANT INSERT(account,school,child),UPDATE(active) ON membership TO @runtime;
