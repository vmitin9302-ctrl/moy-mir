ALTER TABLE accounts DROP CONSTRAINT accounts_role_check;
ALTER TABLE accounts ADD CONSTRAINT accounts_role_check
  CHECK(role IN ('teacher','expert','speech','psychologist','tutor','parent','admin','director'));
DROP POLICY active_scope ON entries;
DROP POLICY diary_visibility ON entries;
CREATE POLICY active_scope ON entries AS RESTRICTIVE FOR ALL USING (
  EXISTS (
    SELECT 1 FROM membership m
    JOIN accounts a ON a.id=m.account AND a.school=m.school
    JOIN schools s ON s.id=m.school
    JOIN pupils p ON p.school=m.school AND p.child=m.child
    JOIN classes g ON g.school=p.school AND g.id=p.class_id
    WHERE m.account=nullif(current_setting('mm.account',true),'')::integer
      AND m.school=entries.school AND m.child=entries.child
      AND m.active AND a.active AND a.role IN ('teacher','parent','expert','speech','psychologist','tutor')
      AND NOT s.archived AND NOT p.archived AND NOT g.archived
  )
);
ALTER POLICY write_own ON entries WITH CHECK (
  author=nullif(current_setting('mm.account',true),'')::integer AND
  EXISTS (SELECT 1 FROM accounts a WHERE a.id=author AND a.active AND a.school=entries.school AND (
    (a.role='teacher' AND kind IN ('school','task','note','reply')) OR
    (a.role='parent' AND kind IN ('reply','result')) OR
    (a.role IN ('expert','speech','psychologist','tutor') AND kind IN ('tip','reply'))
  ))
);

CREATE POLICY diary_visibility ON entries AS RESTRICTIVE FOR ALL
  USING (visibility='family' OR EXISTS (
    SELECT 1 FROM accounts a WHERE a.id=nullif(current_setting('mm.account',true),'')::integer
      AND a.active AND a.school=entries.school AND a.role IN ('teacher','expert','speech','psychologist','tutor')
  ));


CREATE TABLE family_links (
  owner_id integer NOT NULL REFERENCES accounts,
  member_id integer UNIQUE NOT NULL,
  school integer NOT NULL,
  PRIMARY KEY (owner_id,school),
  FOREIGN KEY(member_id,school) REFERENCES accounts(id,school),
  CHECK(owner_id<>member_id)
);
GRANT SELECT,INSERT,DELETE ON family_links TO @runtime;

-- A school may reset its own login, but must never inherit access to another school.
CREATE FUNCTION revoke_family() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM family_links WHERE owner_id=NEW.id OR member_id=NEW.id;
  RETURN NEW;
END $$;
CREATE TRIGGER revoke_family_access AFTER UPDATE OF active,invite_hash ON accounts
  FOR EACH ROW WHEN (NOT NEW.active OR NEW.invite_hash IS NOT NULL)
  EXECUTE FUNCTION revoke_family();
