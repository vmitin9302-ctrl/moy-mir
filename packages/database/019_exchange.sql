ALTER TABLE entries DROP CONSTRAINT entries_lesson_check;
ALTER TABLE entries ADD CONSTRAINT entries_lesson_check CHECK(
 (lesson IS NULL OR (lesson IN ('harvest','shapes','habitats','letters','counting','emotions','routine','compare','travel','market','seasons','palette','reef','custom')
 AND kind IN ('school','task','result'))) AND
 ((custom IS NOT NULL) = (lesson IS NOT DISTINCT FROM 'custom' AND kind='task'))
);

CREATE TABLE lesson_shares(
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school integer NOT NULL,
 sender integer NOT NULL,
 recipient integer NOT NULL CHECK(recipient<>sender),
 lesson integer NOT NULL,
 version integer NOT NULL,
 draft jsonb NOT NULL,
 UNIQUE(sender,lesson,version,recipient),
 FOREIGN KEY(sender,school) REFERENCES accounts(id,school),
 FOREIGN KEY(recipient,school) REFERENCES accounts(id,school)
);
CREATE INDEX incoming_lessons ON lesson_shares(recipient,id);
ALTER TABLE lesson_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_shares FORCE ROW LEVEL SECURITY;
CREATE POLICY participants ON lesson_shares USING(
 nullif(current_setting('mm.account',true),'')::int IN (sender,recipient)
 AND EXISTS(SELECT FROM accounts a JOIN schools s ON s.id=a.school WHERE
 a.id=nullif(current_setting('mm.account',true),'')::int AND a.school=lesson_shares.school
 AND a.active AND NOT s.archived AND a.role='teacher')
) WITH CHECK(
 sender=nullif(current_setting('mm.account',true),'')::int
 AND EXISTS(SELECT FROM accounts a WHERE a.id=recipient AND a.active AND a.role='teacher' AND a.school=lesson_shares.school)
 AND EXISTS(SELECT FROM lesson_drafts d WHERE d.id=lesson AND d.author=sender AND d.school=lesson_shares.school
 AND d.version=lesson_shares.version AND d.draft=lesson_shares.draft)
);
GRANT SELECT,INSERT,DELETE ON lesson_shares TO @runtime;
