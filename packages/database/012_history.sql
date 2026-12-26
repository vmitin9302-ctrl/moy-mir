-- Each saved change contains the preceding values, even on the first edit after upgrade.
CREATE TABLE classbook_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lesson integer NOT NULL REFERENCES scheduled_lessons(id),
  actor integer NOT NULL REFERENCES accounts(id),
  version integer NOT NULL,
  previous jsonb NOT NULL,
  result jsonb NOT NULL,
  changed timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(lesson,version)
);
ALTER TABLE classbook_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE classbook_history FORCE ROW LEVEL SECURITY;
CREATE POLICY history_staff ON classbook_history FOR SELECT USING (
  EXISTS(SELECT 1 FROM scheduled_lessons l JOIN accounts a ON a.school=l.school
    WHERE l.id=classbook_history.lesson AND a.id=nullif(current_setting('mm.account',true),'')::integer
      AND a.role IN ('teacher','expert','speech','psychologist','tutor'))
);
-- Only the trigger owner has INSERT privileges. FORCE RLS also applies to a non-superuser owner.
CREATE POLICY history_append ON classbook_history FOR INSERT WITH CHECK (pg_trigger_depth()>0);
CREATE FUNCTION record_classbook() RETURNS trigger LANGUAGE plpgsql
  SECURITY DEFINER SET search_path = pg_catalog, @schema, pg_temp AS $$
BEGIN
  INSERT INTO classbook_history(lesson,actor,version,previous,result)
  VALUES(NEW.id,NEW.author,NEW.version,
    jsonb_build_object('mark',OLD.mark,'grade',OLD.grade,'feedback',OLD.feedback),
    jsonb_build_object('mark',NEW.mark,'grade',NEW.grade,'feedback',NEW.feedback));
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION record_classbook() FROM PUBLIC;
CREATE TRIGGER record_classbook AFTER UPDATE OF mark,grade,feedback ON scheduled_lessons
  FOR EACH ROW WHEN ((OLD.mark,OLD.grade,OLD.feedback) IS DISTINCT FROM (NEW.mark,NEW.grade,NEW.feedback))
  EXECUTE FUNCTION record_classbook();
GRANT SELECT ON classbook_history TO @runtime;
