-- An issued lesson is immutable. Replacements get new assignment IDs, so a
-- delayed home result cannot complete a different lesson or a newer revision.
ALTER TABLE entries
  ADD COLUMN cancelled_at timestamptz,
  ADD COLUMN replaces integer,
  ADD COLUMN request_id uuid,
  ADD CHECK (kind='task' OR (cancelled_at IS NULL AND replaces IS NULL)),
  ADD CHECK (replaces IS NULL OR replaces < id),
  ADD FOREIGN KEY (school,child,replaces) REFERENCES entries(school,child,id);
CREATE UNIQUE INDEX one_replacement ON entries(replaces) WHERE replaces IS NOT NULL;
CREATE UNIQUE INDEX diary_request ON entries(author,child,request_id) WHERE request_id IS NOT NULL;
ALTER TABLE diary_versions ADD COLUMN request_id uuid;
CREATE UNIQUE INDEX diary_edit_request ON diary_versions(entry,request_id) WHERE request_id IS NOT NULL;

CREATE POLICY issue_active ON entries AS RESTRICTIVE FOR INSERT WITH CHECK (cancelled_at IS NULL);
CREATE POLICY cancel_task ON entries FOR UPDATE USING (
  kind='task' AND cancelled_at IS NULL
  AND author=nullif(current_setting('mm.account',true),'')::integer
  AND EXISTS (SELECT FROM accounts a WHERE a.id=author AND a.role='teacher')
) WITH CHECK (
  kind='task' AND cancelled_at IS NOT NULL
  AND author=nullif(current_setting('mm.account',true),'')::integer
);
GRANT UPDATE(cancelled_at) ON entries TO @runtime;

CREATE FUNCTION check_assignment_state() RETURNS trigger LANGUAGE plpgsql
  SET search_path=pg_catalog,@schema,pg_temp AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(NEW.school,NEW.child);
  IF TG_OP='UPDATE' THEN
    IF EXISTS (SELECT FROM entries WHERE assignment=NEW.id) THEN
      RAISE EXCEPTION 'Completed assignment' USING ERRCODE='23514';
    END IF;
    NEW.cancelled_at := clock_timestamp();
  ELSIF NEW.kind='result' AND NOT EXISTS (
    SELECT FROM entries e WHERE e.school=NEW.school AND e.child=NEW.child AND e.id=NEW.assignment
      AND e.kind='task' AND e.cancelled_at IS NULL
      AND coalesce(e.lesson,'harvest')=coalesce(NEW.lesson,'harvest')
  ) THEN
    RAISE EXCEPTION 'Inactive assignment' USING ERRCODE='23514';
  ELSIF NEW.replaces IS NOT NULL AND NOT EXISTS (
    SELECT FROM entries e WHERE e.school=NEW.school AND e.child=NEW.child AND e.id=NEW.replaces
      AND e.kind='task' AND e.cancelled_at IS NOT NULL AND e.author=NEW.author
  ) THEN
    RAISE EXCEPTION 'Invalid replacement' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER assignment_state BEFORE INSERT OR UPDATE OF cancelled_at ON entries
  FOR EACH ROW WHEN (NEW.kind IN ('task','result')) EXECUTE FUNCTION check_assignment_state();

-- Preserve goal identity for observations and exercise plans. Older updates are
-- attached to version 1. The timestamp on a snapshot marks when it took effect.
ALTER TABLE route_goals
  ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK(version>0),
  ADD COLUMN changed_at timestamptz,
  ADD COLUMN request_id uuid;
ALTER TABLE route_updates
  ADD COLUMN goal_version integer NOT NULL DEFAULT 1 CHECK(goal_version>0),
  ADD COLUMN request_id uuid;
CREATE UNIQUE INDEX goal_request ON route_goals(author,child,request_id) WHERE request_id IS NOT NULL;
CREATE UNIQUE INDEX update_request ON route_updates(author,child,request_id) WHERE request_id IS NOT NULL;

CREATE TABLE route_versions (
  goal integer NOT NULL REFERENCES route_goals(id),
  version integer NOT NULL,
  title text NOT NULL,
  steps text[] NOT NULL,
  starts date NOT NULL,
  ends date NOT NULL,
  effective timestamptz NOT NULL,
  PRIMARY KEY(goal,version)
);
ALTER TABLE route_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE route_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY goal_history_visible ON route_versions FOR SELECT USING (
  EXISTS (SELECT FROM route_goals g WHERE g.id=route_versions.goal)
);
CREATE POLICY archive_goal ON route_versions FOR INSERT WITH CHECK (pg_trigger_depth()>0);
GRANT SELECT ON route_versions TO @runtime;
CREATE POLICY initial_goal ON route_goals AS RESTRICTIVE FOR INSERT
  WITH CHECK (version=1 AND changed_at IS NULL);
CREATE POLICY revise_goal ON route_goals FOR UPDATE USING (
  author=nullif(current_setting('mm.account',true),'')::integer
  AND EXISTS (SELECT FROM accounts a WHERE a.id=author AND a.role IN ('teacher','expert','speech','psychologist','tutor'))
);
GRANT UPDATE(title,steps,starts,ends) ON route_goals TO @runtime;

CREATE FUNCTION save_goal_version() RETURNS trigger LANGUAGE plpgsql
  SECURITY DEFINER SET search_path=pg_catalog,@schema,pg_temp AS $$
BEGIN
  INSERT INTO route_versions(goal,version,title,steps,starts,ends,effective)
    VALUES(OLD.id,OLD.version,OLD.title,OLD.steps,OLD.starts,OLD.ends,coalesce(OLD.changed_at,OLD.created));
  NEW.changed_at:=clock_timestamp();
  NEW.version:=OLD.version+1;
  RETURN NEW;
END $$;
CREATE TRIGGER archive_goal BEFORE UPDATE OF title,steps,starts,ends ON route_goals
  FOR EACH ROW EXECUTE FUNCTION save_goal_version();

-- Includes observations and reviews written through the exercise workflow.
CREATE FUNCTION stamp_progress() RETURNS trigger LANGUAGE plpgsql
  SET search_path=pg_catalog,@schema,pg_temp AS $$
BEGIN
  SELECT version INTO NEW.goal_version FROM route_goals
    WHERE id=NEW.goal AND school=NEW.school AND child=NEW.child;
  RETURN NEW;
END $$;
CREATE TRIGGER stamp_progress BEFORE INSERT ON route_updates
  FOR EACH ROW EXECUTE FUNCTION stamp_progress();
