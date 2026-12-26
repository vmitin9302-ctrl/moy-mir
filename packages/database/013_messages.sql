-- Contacts and message visibility follow both live memberships, including class moves.
CREATE VIEW message_members WITH (security_invoker = true) AS
  SELECT m.school,m.child,m.account,a.role
  FROM membership m
  JOIN accounts a ON a.id=m.account AND a.school=m.school
  JOIN schools s ON s.id=m.school
  JOIN pupils p ON p.school=m.school AND p.child=m.child
  JOIN classes g ON g.school=m.school AND g.id=p.class_id
  WHERE m.active AND a.active AND NOT s.archived AND NOT p.archived AND NOT g.archived
    AND a.role IN ('teacher','expert','speech','psychologist','tutor','parent');
GRANT SELECT ON message_members TO @runtime;

CREATE TABLE private_messages (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL,
  child integer NOT NULL,
  sender integer NOT NULL,
  recipient integer NOT NULL,
  body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 1200),
  created timestamptz NOT NULL DEFAULT clock_timestamp(),
  seen boolean NOT NULL DEFAULT false,
  FOREIGN KEY(sender,school,child) REFERENCES membership(account,school,child),
  FOREIGN KEY(recipient,school,child) REFERENCES membership(account,school,child),
  CHECK (sender<>recipient)
);
CREATE INDEX sent_by_pupil ON private_messages(sender,school,child,id);
CREATE INDEX received_by_pupil ON private_messages(recipient,school,child,id);
ALTER TABLE private_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_messages FORCE ROW LEVEL SECURITY;
CREATE POLICY live_pair ON private_messages AS RESTRICTIVE FOR ALL USING (
  EXISTS (
    SELECT 1 FROM message_members a JOIN message_members b USING(school,child)
    WHERE a.account=private_messages.sender AND b.account=private_messages.recipient
      AND a.school=private_messages.school AND a.child=private_messages.child
      AND (a.role='parent')<>(b.role='parent')
  )
);
CREATE POLICY participants ON private_messages FOR SELECT USING (
  nullif(current_setting('mm.account',true),'')::integer IN (sender,recipient)
);
CREATE POLICY write_message ON private_messages FOR INSERT WITH CHECK (
  sender=nullif(current_setting('mm.account',true),'')::integer AND NOT seen
);
CREATE POLICY read_receipt ON private_messages FOR UPDATE
  USING (recipient=nullif(current_setting('mm.account',true),'')::integer)
  WITH CHECK (recipient=nullif(current_setting('mm.account',true),'')::integer AND seen);
GRANT SELECT, INSERT(school,child,sender,recipient,body), UPDATE(seen) ON private_messages TO @runtime;

-- Alert content is derived from RLS-filtered source rows. A new version is unread again.
ALTER TABLE scheduled_lessons ADD COLUMN changed_at timestamptz NOT NULL DEFAULT clock_timestamp();
CREATE FUNCTION touch_schedule() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.changed_at := clock_timestamp();
  RETURN NEW;
END $$;
CREATE TRIGGER notification_schedule BEFORE UPDATE ON scheduled_lessons
  FOR EACH ROW EXECUTE FUNCTION touch_schedule();

CREATE TABLE notification_reads (
  account integer NOT NULL,
  school integer NOT NULL,
  child integer NOT NULL,
  token text NOT NULL CHECK(length(token) BETWEEN 1 AND 50),
  PRIMARY KEY(account,school,child,token),
  FOREIGN KEY(account,school,child) REFERENCES membership(account,school,child)
);
ALTER TABLE notification_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_reads FORCE ROW LEVEL SECURITY;
CREATE POLICY own_alerts ON notification_reads FOR ALL USING (
  account=nullif(current_setting('mm.account',true),'')::integer
  AND EXISTS (SELECT 1 FROM message_members m WHERE m.account=notification_reads.account
    AND m.school=notification_reads.school AND m.child=notification_reads.child AND m.role='parent')
);
GRANT SELECT,INSERT ON notification_reads TO @runtime;
