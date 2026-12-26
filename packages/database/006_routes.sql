CREATE TABLE route_goals (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL,
  child integer NOT NULL,
  author integer NOT NULL,
  title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 200),
  steps text[] NOT NULL CHECK(
    array_ndims(steps)=1 AND cardinality(steps) BETWEEN 1 AND 20
    AND array_position(steps,NULL) IS NULL AND NOT (''=ANY(steps))
  ),
  starts date NOT NULL,
  ends date NOT NULL CHECK(ends>=starts),
  created timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY(author,school,child) REFERENCES membership(account,school,child),
  UNIQUE(school,child,id)
);
CREATE TABLE route_updates (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL,
  child integer NOT NULL,
  author integer NOT NULL,
  goal integer NOT NULL,
  kind text NOT NULL CHECK(kind IN ('review','observation')),
  body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 1000),
  completed integer,
  recommendation text,
  created timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY(school,child,goal) REFERENCES route_goals(school,child,id),
  FOREIGN KEY(author,school,child) REFERENCES membership(account,school,child),
  CHECK(
    (kind='observation' AND completed IS NULL AND recommendation IS NULL)
    OR (kind='review' AND completed IS NOT NULL AND completed BETWEEN 0 AND 20
        AND recommendation IS NOT NULL AND length(btrim(recommendation)) BETWEEN 1 AND 1000)
  )
);
CREATE INDEX route_goal_history ON route_updates(goal,id DESC);

ALTER TABLE route_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE route_goals FORCE ROW LEVEL SECURITY;
ALTER TABLE route_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE route_updates FORCE ROW LEVEL SECURITY;

-- A pupil's plan is visible only while the account, link and school context are active.
CREATE POLICY goal_membership ON route_goals AS RESTRICTIVE FOR ALL USING (
  EXISTS (
    SELECT 1 FROM membership m
    JOIN accounts a ON a.id=m.account AND a.school=m.school
    JOIN schools s ON s.id=m.school
    JOIN pupils p ON p.school=m.school AND p.child=m.child
    JOIN classes g ON g.school=p.school AND g.id=p.class_id
    WHERE m.account=nullif(current_setting('mm.account',true),'')::integer
      AND m.school=route_goals.school AND m.child=route_goals.child
      AND m.active AND a.active AND a.role IN ('teacher','expert','speech','psychologist','tutor','parent')
      AND NOT s.archived AND NOT p.archived AND NOT g.archived
  )
);
CREATE POLICY goal_read ON route_goals FOR SELECT USING (true);
CREATE POLICY goal_add ON route_goals FOR INSERT WITH CHECK (
  author=nullif(current_setting('mm.account',true),'')::integer
  AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=author AND a.role IN ('teacher','expert','speech','psychologist','tutor'))
);
-- Updates inherit goal visibility, including when a membership or a class is archived.
CREATE POLICY progress_read ON route_updates FOR SELECT USING (
  EXISTS (SELECT 1 FROM route_goals g WHERE g.id=route_updates.goal)
);
CREATE POLICY progress_add ON route_updates FOR INSERT WITH CHECK (
  author=nullif(current_setting('mm.account',true),'')::integer
  AND EXISTS(
    SELECT 1 FROM route_goals g JOIN accounts a ON a.id=route_updates.author
    WHERE g.id=route_updates.goal AND g.school=route_updates.school AND g.child=route_updates.child
    AND ((a.role='parent' AND kind='observation')
      OR (a.role IN ('teacher','expert','speech','psychologist','tutor') AND kind='review'
        AND completed<=cardinality(g.steps)))
  )
);
GRANT SELECT,INSERT ON route_goals,route_updates TO @runtime;
