CREATE TABLE schools (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);
CREATE TABLE pupils (
  school integer REFERENCES schools,
  child integer NOT NULL CHECK (child >= 0),
  PRIMARY KEY(school,child)
);
CREATE TABLE accounts (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  login text UNIQUE NOT NULL CHECK(login=lower(login)),
  school integer NOT NULL REFERENCES schools,
  role text NOT NULL CHECK (role IN ('teacher','parent','expert')),
  password_hash text,
  invite_hash text UNIQUE,
  invite_until timestamptz,
  active boolean NOT NULL DEFAULT true,
  UNIQUE(id,school)
);
CREATE TABLE membership (
  account integer NOT NULL,
  school integer NOT NULL,
  child integer NOT NULL,
  PRIMARY KEY(account,school,child),
  FOREIGN KEY(account,school) REFERENCES accounts(id,school),
  FOREIGN KEY(school,child) REFERENCES pupils
);
CREATE TABLE sessions (
  digest text PRIMARY KEY,
  account integer NOT NULL REFERENCES accounts,
  expires timestamptz NOT NULL
);
CREATE INDEX sessions_account ON sessions(account);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE TABLE audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred timestamptz NOT NULL DEFAULT now(),
  account integer REFERENCES accounts,
  event text NOT NULL
);
CREATE TABLE entries (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL,
  child integer NOT NULL,
  author integer NOT NULL,
  kind text NOT NULL CHECK (kind IN ('school','task','note','result','reply','tip')),
  body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 1000),
  created timestamptz NOT NULL DEFAULT now(),
  assignment integer,
  CHECK ((kind='result')=(assignment IS NOT NULL)),
  UNIQUE(school,child,id),
  FOREIGN KEY(author,school,child) REFERENCES membership(account,school,child),
  FOREIGN KEY(school,child,assignment) REFERENCES entries(school,child,id)
);
CREATE UNIQUE INDEX completed_once ON entries(assignment) WHERE assignment IS NOT NULL;
CREATE INDEX journal_feed ON entries(school,child,id DESC);
ALTER TABLE entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE entries FORCE ROW LEVEL SECURITY;
CREATE POLICY read_own ON entries FOR SELECT USING (
  EXISTS (SELECT 1 FROM membership m
    WHERE m.account=nullif(current_setting('mm.account',true),'')::integer
    AND m.school=entries.school AND m.child=entries.child)
);
CREATE POLICY write_own ON entries FOR INSERT WITH CHECK (
  author=nullif(current_setting('mm.account',true),'')::integer AND
  EXISTS (SELECT 1 FROM accounts a WHERE a.id=author AND a.active AND a.school=entries.school AND (
    (a.role='teacher' AND kind IN ('school','task','note')) OR
    (a.role='parent' AND kind IN ('reply','result')) OR
    (a.role='expert' AND kind='tip')
  ))
);
GRANT USAGE ON SCHEMA @schema TO @runtime;
GRANT SELECT ON schools,accounts,membership,pupils,entries TO @runtime;
GRANT UPDATE(password_hash,invite_hash,invite_until) ON accounts TO @runtime;
GRANT SELECT,INSERT,DELETE ON sessions TO @runtime;
GRANT INSERT ON entries,audit TO @runtime;
