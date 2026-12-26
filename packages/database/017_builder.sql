ALTER TABLE entries DROP CONSTRAINT entries_lesson_check;
ALTER TABLE entries ADD COLUMN custom jsonb;
ALTER TABLE entries ADD CONSTRAINT entries_lesson_check CHECK(
 (lesson IS NULL OR (lesson IN ('harvest','shapes','habitats','letters','counting','emotions','routine','compare','travel','custom')
 AND kind IN ('school','task','result'))) AND
 ((custom IS NOT NULL) = (lesson IS NOT DISTINCT FROM 'custom' AND kind='task'))
);
CREATE TABLE lesson_drafts(
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school integer NOT NULL,
 author integer NOT NULL,
 draft jsonb NOT NULL,
 version integer NOT NULL DEFAULT 1,
 state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','pending','published','returned')),
 FOREIGN KEY(author,school) REFERENCES accounts(id,school)
);
CREATE INDEX lessons_by_author ON lesson_drafts(school,author,id);
ALTER TABLE lesson_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_drafts FORCE ROW LEVEL SECURITY;
CREATE POLICY lesson_owner ON lesson_drafts FOR ALL USING (
 author=nullif(current_setting('mm.account',true),'')::int AND EXISTS
 (SELECT FROM accounts a JOIN schools s ON s.id=a.school WHERE a.id=author AND a.active AND NOT s.archived AND a.role='teacher')
) WITH CHECK (author=nullif(current_setting('mm.account',true),'')::int AND state IN ('draft','pending'));
CREATE POLICY reviewed ON lesson_drafts FOR SELECT USING(
 EXISTS (SELECT FROM accounts a JOIN schools s ON s.id=a.school
 WHERE a.id=nullif(current_setting('mm.account',true),'')::int AND a.school=lesson_drafts.school AND a.active AND NOT s.archived
 AND ((a.role='teacher' AND state='published') OR (a.role='director' AND state IN ('pending','published','returned'))))
);
CREATE POLICY reviewer ON lesson_drafts FOR UPDATE USING(
 state IN ('pending','published') AND EXISTS(SELECT FROM accounts a WHERE a.id=nullif(current_setting('mm.account',true),'')::int
 AND a.school=lesson_drafts.school AND a.role='director' AND a.active)
) WITH CHECK (state IN ('published','returned') AND EXISTS(SELECT FROM accounts a
 WHERE a.id=nullif(current_setting('mm.account',true),'')::int AND a.school=lesson_drafts.school AND a.role='director' AND a.active));
GRANT SELECT,INSERT,UPDATE,DELETE ON lesson_drafts TO @runtime;

CREATE TABLE learner_preferences(
 account integer NOT NULL,school integer NOT NULL,child integer NOT NULL,
 settings jsonb NOT NULL,version integer NOT NULL DEFAULT 1,
 PRIMARY KEY(account,school,child),
 FOREIGN KEY(account,school,child) REFERENCES membership(account,school,child) ON DELETE CASCADE
);
ALTER TABLE learner_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE learner_preferences FORCE ROW LEVEL SECURITY;
CREATE POLICY own_preferences ON learner_preferences USING (
 account=nullif(current_setting('mm.account',true),'')::integer AND EXISTS(
 SELECT FROM message_members m WHERE m.account=learner_preferences.account
 AND m.school=learner_preferences.school AND m.child=learner_preferences.child AND m.role IN ('parent','teacher'))
);
GRANT SELECT,INSERT,UPDATE ON learner_preferences TO @runtime;
