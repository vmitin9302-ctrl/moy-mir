ALTER TABLE entries DROP CONSTRAINT entries_lesson_check;
ALTER TABLE entries ADD CONSTRAINT entries_lesson_check CHECK(
 (lesson IS NULL OR (lesson IN ('harvest','shapes','habitats','letters','counting','emotions','routine','compare','travel','market','seasons','custom')
 AND kind IN ('school','task','result'))) AND
 ((custom IS NOT NULL) = (lesson IS NOT DISTINCT FROM 'custom' AND kind='task'))
);

CREATE TABLE personal_cards(
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 account integer NOT NULL, school integer NOT NULL, child integer NOT NULL,
 phrase text NOT NULL CHECK(length(btrim(phrase)) BETWEEN 1 AND 80),
 photo bytea CHECK(octet_length(photo) BETWEEN 1 AND 196608),
 pcm bytea CHECK(octet_length(pcm) BETWEEN 2 AND 480000 AND octet_length(pcm)%2=0),
 version integer NOT NULL DEFAULT 1,
 UNIQUE(account,school,child,phrase),
 FOREIGN KEY(account,school,child) REFERENCES membership(account,school,child) ON DELETE CASCADE
);
ALTER TABLE personal_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_cards FORCE ROW LEVEL SECURITY;
CREATE POLICY my_cards ON personal_cards USING(
 account=nullif(current_setting('mm.account',true),'')::integer AND EXISTS(
 SELECT FROM message_members m WHERE m.account=personal_cards.account AND m.school=personal_cards.school
 AND m.child=personal_cards.child AND m.role IN ('parent','teacher'))
);
GRANT SELECT,INSERT,UPDATE,DELETE ON personal_cards TO @runtime;

CREATE TABLE lesson_revisions(
 lesson integer NOT NULL REFERENCES lesson_drafts ON DELETE CASCADE,
 version integer NOT NULL,
 draft jsonb NOT NULL,
 saved timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(lesson,version)
);
ALTER TABLE lesson_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_revisions FORCE ROW LEVEL SECURITY;
CREATE POLICY author_revisions ON lesson_revisions USING(
 EXISTS(SELECT FROM lesson_drafts d WHERE d.id=lesson AND d.author=nullif(current_setting('mm.account',true),'')::integer)
);
GRANT SELECT,INSERT ON lesson_revisions TO @runtime;

CREATE FUNCTION archive_lesson() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,@schema,pg_temp AS $$
 BEGIN
  INSERT INTO lesson_revisions(lesson,version,draft) VALUES (OLD.id,OLD.version,OLD.draft);
  RETURN NEW;
 END $$;
CREATE TRIGGER lesson_copy BEFORE UPDATE OF draft ON lesson_drafts
 FOR EACH ROW EXECUTE FUNCTION archive_lesson();
