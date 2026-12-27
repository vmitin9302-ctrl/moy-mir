-- Keep historical rows for the operator. Old links can no longer be used
-- by an application account, including by the notification worker.
DROP TRIGGER revoke_family_access ON accounts;
DROP FUNCTION revoke_family();
REVOKE ALL ON family_links FROM @runtime;
REVOKE INSERT(name) ON schools FROM @runtime;

-- Existing higher grades stay in the backup, hidden from the first-grade client.
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
CREATE POLICY first_grade ON classes TO @runtime
  USING (name COLLATE "C" ~* '^1([ -]?[А-ЯЁа-яё]| класс)?$')
  WITH CHECK (name COLLATE "C" ~ '^1( [А-ЯЁ])?$');
ALTER TABLE classes ADD COLUMN started_by integer REFERENCES accounts;
GRANT INSERT(started_by) ON classes TO @runtime;
ALTER TABLE accounts
  ADD COLUMN issued_by integer REFERENCES accounts,
  ADD COLUMN temporary_until timestamptz,
  ADD CHECK(issued_by IS NULL OR role='parent'),
  ADD CHECK(temporary_until IS NULL OR issued_by IS NOT NULL);
GRANT INSERT(issued_by),UPDATE(temporary_until) ON accounts TO @runtime;

-- Request receipts do not contain children, credentials or password hashes.
CREATE TABLE roster_receipts (
  teacher integer NOT NULL REFERENCES accounts,
  request_id uuid NOT NULL,
  PRIMARY KEY(teacher, request_id)
);
ALTER TABLE roster_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE roster_receipts FORCE ROW LEVEL SECURITY;
CREATE POLICY own_receipt ON roster_receipts USING (
  teacher=nullif(current_setting('mm.account',true),'')::integer
  AND EXISTS (SELECT FROM accounts a WHERE a.id=teacher AND a.active AND a.role='teacher')
);
GRANT SELECT,INSERT ON roster_receipts TO @runtime;

-- An administrator of one installation cannot see events for another.
CREATE OR REPLACE VIEW platform_events WITH (security_barrier=true) AS
  SELECT e.occurred,
    CASE
      WHEN e.event IN ('activate','activate.mfa') THEN 'activation'
      WHEN e.event IN ('login','login.mfa') THEN 'login'
      WHEN e.event IN ('logout','logout-all') THEN 'logout'
      WHEN e.event IN ('password','mfa') THEN 'account'
      WHEN e.event IN ('activate.failed','login.failed','password.failed') THEN 'refused'
      WHEN e.event='mfa.failed' THEN 'factor'
      WHEN e.event ~ '^admin\.rejected\.(400|403|409)$' THEN 'rejected'
      WHEN e.event ~ '^admin\.school\.[0-9]+$' THEN 'school'
      WHEN e.event ~ '^admin\.(class|pupil)\.[0-9]+$' OR e.event='roster.add' THEN 'roster'
      WHEN e.event ~ '^admin\.(invite|reissue|account)\.[0-9]+$' OR e.event='roster.reissue' THEN 'access'
    END AS kind
  FROM audit e
  JOIN accounts a ON a.id=nullif(current_setting('mm.account',true),'')::int
  JOIN accounts subject ON subject.id=e.account AND subject.school=a.school
  WHERE a.active AND a.role='admin' AND a.totp_secret IS NOT NULL
    AND (e.event IN ('activate','activate.mfa','login','login.mfa','logout','logout-all','password','mfa',
                     'activate.failed','login.failed','password.failed','mfa.failed','roster.add','roster.reissue')
         OR e.event ~ '^admin\.(school|class|pupil|invite|reissue|account|rejected)\.[0-9]+$')
  ORDER BY e.id DESC LIMIT 80;
