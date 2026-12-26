CREATE TABLE diary_files (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entry integer NOT NULL REFERENCES entries(id),
  slot smallint NOT NULL CHECK (slot IN (1,2)),
  name text NOT NULL CHECK (length(name) BETWEEN 5 AND 100),
  mime text NOT NULL CHECK (mime IN ('image/png','image/jpeg','text/plain')),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 524288),
  UNIQUE (entry,slot)
);
ALTER TABLE diary_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE diary_files FORCE ROW LEVEL SECURITY;

-- An attachment follows its parent even after access revocation or archiving.
CREATE POLICY file_read ON diary_files FOR SELECT USING (
  EXISTS (SELECT 1 FROM entries e WHERE e.id=diary_files.entry)
);
CREATE POLICY file_add ON diary_files FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM entries e WHERE e.id=diary_files.entry
      AND e.author=nullif(current_setting('mm.account',true),'')::integer
      AND e.kind IN ('note','reply','tip')
  )
);
GRANT SELECT,INSERT ON diary_files TO @runtime;
