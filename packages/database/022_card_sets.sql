-- A private selection of standard pictograms. It cannot contain recordings or photos.
CREATE TABLE communication_sets (
 account integer NOT NULL,
 school integer NOT NULL,
 child integer NOT NULL,
 version integer NOT NULL DEFAULT 1 CHECK(version>0),
 groups jsonb NOT NULL CHECK(
  jsonb_typeof(groups)='array' AND jsonb_array_length(groups)=3
  AND pg_column_size(groups)<=8192
 ),
 PRIMARY KEY(account,school,child),
 FOREIGN KEY(account,school,child) REFERENCES membership(account,school,child) ON DELETE CASCADE
);
ALTER TABLE communication_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_sets FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_of_sets ON communication_sets USING(
 account=nullif(current_setting('mm.account',true),'')::integer AND EXISTS(
 SELECT FROM message_members m WHERE m.account=communication_sets.account
 AND m.school=communication_sets.school AND m.child=communication_sets.child
 AND m.role IN ('parent','teacher'))
);
GRANT SELECT, INSERT, UPDATE(groups,version) ON communication_sets TO @runtime;
