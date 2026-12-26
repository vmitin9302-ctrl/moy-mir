ALTER TABLE entries
  ADD COLUMN category text NOT NULL DEFAULT 'study'
    CHECK(category IN ('study','wellbeing','communication','independence','nutrition','rest','success','home','advice')),
  ADD COLUMN visibility text NOT NULL DEFAULT 'family'
    CHECK(visibility IN ('family','staff')),
  ADD COLUMN reply_to integer,
  ADD CHECK (visibility='family' OR kind IN ('note','tip','reply')),
  ADD CHECK (reply_to IS NULL OR (kind='reply' AND reply_to < id)),
  ADD UNIQUE (school,child,id,visibility,category),
  ADD FOREIGN KEY(school,child,reply_to,visibility,category)
    REFERENCES entries(school,child,id,visibility,category);

-- Restrictive policies also require all membership checks from migration 002.
CREATE POLICY diary_visibility ON entries AS RESTRICTIVE FOR ALL
  USING (visibility='family' OR EXISTS (
    SELECT 1 FROM accounts a WHERE a.id=nullif(current_setting('mm.account',true),'')::integer
      AND a.active AND a.school=entries.school AND a.role IN ('teacher','expert')
  ));

-- Edits only append new versions. Access always follows the current rights on the original.
CREATE TABLE diary_versions (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entry integer NOT NULL REFERENCES entries(id),
  body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 1000),
  created timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX diary_history ON diary_versions(entry,id DESC);
ALTER TABLE diary_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE diary_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY diary_history_read ON diary_versions FOR SELECT USING (
  EXISTS (SELECT 1 FROM entries e WHERE e.id=diary_versions.entry)
);
CREATE POLICY diary_history_add ON diary_versions FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM entries e WHERE e.id=diary_versions.entry
    AND e.kind IN ('note','tip','reply')
    AND e.author=nullif(current_setting('mm.account',true),'')::integer)
);
GRANT SELECT,INSERT ON diary_versions TO @runtime;
