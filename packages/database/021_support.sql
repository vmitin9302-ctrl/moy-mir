-- A school records the expert's decision for a particular revision.
-- Later decisions never silently re-enable an earlier assignment.
CREATE TABLE exercise_reviews (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL,
  reviewer integer NOT NULL,
  exercise text NOT NULL CHECK(length(exercise) BETWEEN 1 AND 50),
  revision text NOT NULL CHECK(length(revision)=64),
  approved boolean NOT NULL,
  basis text NOT NULL CHECK(length(btrim(basis)) BETWEEN 1 AND 240),
  created timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(school,exercise,id),
  FOREIGN KEY(reviewer,school) REFERENCES accounts(id,school)
);
CREATE INDEX review_current ON exercise_reviews (school,exercise,id DESC);
ALTER TABLE exercise_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_reviews FORCE ROW LEVEL SECURITY;

CREATE POLICY review_visible ON exercise_reviews FOR SELECT USING (
  EXISTS (SELECT FROM accounts a JOIN schools s ON s.id=a.school
    WHERE a.id=nullif(current_setting('mm.account',true),'')::int
      AND a.active AND NOT s.archived AND a.school=exercise_reviews.school
      AND a.role IN ('director','teacher','parent','speech','expert','tutor','psychologist'))
);
CREATE POLICY review_author ON exercise_reviews FOR INSERT WITH CHECK (
  reviewer=nullif(current_setting('mm.account',true),'')::int AND
  EXISTS (SELECT FROM accounts a JOIN schools s ON s.id=a.school
    WHERE a.id=exercise_reviews.reviewer AND a.school=exercise_reviews.school
      AND a.active AND NOT s.archived AND a.role='director')
);
GRANT SELECT,INSERT ON exercise_reviews TO @runtime;

CREATE TABLE exercise_plans (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL,
  child integer NOT NULL,
  author integer NOT NULL,
  exercise text NOT NULL,
  review integer NOT NULL,
  goal integer NOT NULL,
  difficulty text NOT NULL CHECK(difficulty IN ('easy','standard','stretch')),
  created timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated timestamptz NOT NULL DEFAULT clock_timestamp(),
  version integer NOT NULL DEFAULT 1,
  feedback text CHECK(length(btrim(feedback)) BETWEEN 1 AND 900),
  state text NOT NULL DEFAULT 'assigned' CHECK(state IN ('assigned','reported','completed','cancelled')),
  result text CHECK(length(btrim(result)) BETWEEN 1 AND 900),
  CHECK ((state='completed')=(result IS NOT NULL)),
  CHECK (state<>'reported' OR feedback IS NOT NULL),
  FOREIGN KEY(author,school,child) REFERENCES membership(account,school,child),
  FOREIGN KEY(school,child,goal) REFERENCES route_goals(school,child,id),
  FOREIGN KEY(school,exercise,review) REFERENCES exercise_reviews(school,exercise,id)
);
CREATE INDEX plans_child ON exercise_plans(school,child,id DESC);
CREATE UNIQUE INDEX current_plan ON exercise_plans(school,child,author,exercise,goal,review)
  WHERE state IN ('assigned','reported');
ALTER TABLE exercise_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_plans FORCE ROW LEVEL SECURITY;
CREATE POLICY plan_reader ON exercise_plans FOR SELECT USING (
  EXISTS (SELECT FROM message_members m
    WHERE m.account=nullif(current_setting('mm.account',true),'')::int
      AND m.school=exercise_plans.school AND m.child=exercise_plans.child)
);
CREATE POLICY plan_author ON exercise_plans FOR INSERT WITH CHECK (
  author=nullif(current_setting('mm.account',true),'')::int AND state='assigned'
  AND version=1 AND feedback IS NULL
  AND EXISTS (SELECT FROM message_members m
    WHERE m.account=exercise_plans.author AND m.school=exercise_plans.school
      AND m.child=exercise_plans.child AND m.role IN ('expert','speech','tutor','psychologist'))
  AND EXISTS (SELECT FROM exercise_reviews r WHERE r.id=exercise_plans.review AND r.approved
    AND NOT EXISTS (SELECT FROM exercise_reviews later
      WHERE later.school=r.school AND later.exercise=r.exercise AND later.id>r.id))
);
CREATE POLICY plan_change ON exercise_plans FOR UPDATE USING (
  state IN ('assigned','reported')
  AND EXISTS (SELECT FROM message_members m WHERE m.school=exercise_plans.school
    AND m.child=exercise_plans.child AND m.account=nullif(current_setting('mm.account',true),'')::int
    AND (m.account=exercise_plans.author OR (m.role='parent' AND exercise_plans.state='assigned')))
) WITH CHECK (
  EXISTS (SELECT FROM message_members m WHERE m.school=exercise_plans.school
    AND m.child=exercise_plans.child AND m.account=nullif(current_setting('mm.account',true),'')::int
    AND ((m.account=exercise_plans.author AND exercise_plans.state IN ('completed','cancelled'))
      OR (m.role='parent' AND exercise_plans.state='reported')))
);
-- Protect family feedback and reject a stale decision even with direct runtime SQL.
CREATE FUNCTION check_exercise_transition() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,@schema,pg_temp AS $$
 BEGIN
  IF NEW.state<>'reported' AND NEW.feedback IS DISTINCT FROM OLD.feedback THEN
    RAISE EXCEPTION 'immutable feedback';
  END IF;
  IF NEW.state<>'cancelled' AND NOT EXISTS (
    SELECT FROM exercise_reviews r WHERE r.id=NEW.review AND r.approved
      AND NOT EXISTS (SELECT FROM exercise_reviews later
        WHERE later.school=r.school AND later.exercise=r.exercise AND later.id>r.id)
  ) THEN RAISE EXCEPTION 'review changed'; END IF;
  NEW.updated:=clock_timestamp();
  NEW.version:=OLD.version+1;
  RETURN NEW;
 END $$;
CREATE TRIGGER exercise_transition BEFORE UPDATE ON exercise_plans
 FOR EACH ROW EXECUTE FUNCTION check_exercise_transition();
GRANT SELECT, INSERT, UPDATE(feedback,state,result) ON exercise_plans TO @runtime;
