ALTER TABLE entries DROP CONSTRAINT entries_lesson_check;
ALTER TABLE entries ADD CONSTRAINT entries_lesson_check
  CHECK(lesson IS NULL OR (lesson IN ('harvest','shapes','habitats','letters','counting','emotions','routine')
    AND kind IN ('school','task','result')));

CREATE TABLE notification_settings (
  account integer NOT NULL, school integer NOT NULL, child integer NOT NULL,
  diary boolean NOT NULL, schedule boolean NOT NULL, results boolean NOT NULL,
  routes boolean NOT NULL, calendar boolean NOT NULL, messages boolean NOT NULL,
  PRIMARY KEY(account,school,child),
  FOREIGN KEY(account,school,child) REFERENCES membership(account,school,child) ON DELETE CASCADE
);
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings FORCE ROW LEVEL SECURITY;
CREATE POLICY family_preferences ON notification_settings USING (
  account=nullif(current_setting('mm.account',true),'')::int
  AND EXISTS (SELECT FROM message_members m WHERE m.account=notification_settings.account
    AND m.school=notification_settings.school AND m.child=notification_settings.child AND m.role='parent')
);
GRANT SELECT,INSERT,UPDATE ON notification_settings TO @runtime;

CREATE TABLE push_devices (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account integer NOT NULL REFERENCES accounts ON DELETE CASCADE,
  session_digest text NOT NULL REFERENCES sessions(digest) ON DELETE CASCADE,
  endpoint text NOT NULL CHECK(length(endpoint) BETWEEN 1 AND 1800),
  keys jsonb NOT NULL,
  since_ms bigint NOT NULL DEFAULT floor(extract(epoch FROM clock_timestamp())*1000),
  retry_after timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_digest,account,endpoint)
);
ALTER TABLE push_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_devices FORCE ROW LEVEL SECURITY;
CREATE POLICY own_device ON push_devices USING (
  account=nullif(current_setting('mm.account',true),'')::int AND
  session_digest=current_setting('mm.device_session',true)
);
CREATE POLICY pending_devices ON push_devices FOR SELECT USING (current_setting('mm.delivery',true)='on');
GRANT SELECT,INSERT,UPDATE,DELETE ON push_devices TO @runtime;
