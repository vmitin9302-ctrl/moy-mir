CREATE TABLE school_closures (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  school integer NOT NULL REFERENCES schools,
  name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 100),
  category text NOT NULL CHECK(category IN ('holiday','vacation')),
  first_day date NOT NULL,
  last_day date NOT NULL,
  CHECK (first_day >= DATE '2000-01-01' AND last_day <= DATE '2099-12-31' AND last_day >= first_day),
  EXCLUDE USING gist (int8range(school,school,'[]') WITH &&, daterange(first_day,last_day,'[]') WITH &&)
);
CREATE INDEX closures_by_school ON school_closures(school,first_day);
ALTER TABLE school_closures ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_closures FORCE ROW LEVEL SECURITY;
CREATE POLICY calendar_read ON school_closures FOR SELECT USING (
  EXISTS (SELECT 1 FROM accounts a JOIN schools s ON s.id=a.school
    WHERE a.id=nullif(current_setting('mm.account',true),'')::integer AND a.active
    AND a.role<>'admin' AND NOT s.archived AND a.school=school_closures.school)
);
CREATE POLICY calendar_director ON school_closures FOR ALL USING (
  EXISTS (SELECT 1 FROM accounts a JOIN schools s ON s.id=a.school
    WHERE a.id=nullif(current_setting('mm.account',true),'')::integer AND a.active
    AND a.role='director' AND NOT s.archived AND a.school=school_closures.school)
);
GRANT SELECT,INSERT(school,name,category,first_day,last_day),DELETE ON school_closures TO @runtime;

-- The director cannot read lesson details. Only test for a collision after checking the
-- caller and school. Fail closed if the migration owner cannot see all reservations.
CREATE FUNCTION check_closure() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, @schema, pg_temp SET row_security = off AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM accounts a JOIN schools s ON s.id=a.school
                 WHERE a.id=nullif(current_setting('mm.account',true),'')::integer AND a.active
                 AND a.role='director' AND NOT s.archived AND a.school=NEW.school) THEN
    RAISE insufficient_privilege;
  END IF;
  PERFORM pg_advisory_xact_lock(-NEW.school::bigint);
  IF EXISTS (SELECT 1 FROM scheduled_lessons WHERE school=NEW.school AND NOT cancelled
             AND starts>=NEW.first_day AND starts<NEW.last_day+1) THEN
    RAISE exclusion_violation USING MESSAGE='Day already booked';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION check_closure() FROM PUBLIC;
CREATE TRIGGER closure_unoccupied BEFORE INSERT ON school_closures
  FOR EACH ROW EXECUTE FUNCTION check_closure();

CREATE FUNCTION check_lesson_day() RETURNS trigger LANGUAGE plpgsql
SET search_path = pg_catalog, @schema, pg_temp AS $$
BEGIN
  PERFORM pg_advisory_xact_lock_shared(-NEW.school::bigint);
  IF EXISTS (SELECT 1 FROM school_closures WHERE school=NEW.school
             AND NEW.starts::date BETWEEN first_day AND last_day) THEN
    RAISE exclusion_violation USING MESSAGE='School closed';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION check_lesson_day() FROM PUBLIC;
CREATE TRIGGER day_open BEFORE INSERT OR UPDATE OF starts,cancelled ON scheduled_lessons
  FOR EACH ROW WHEN (NOT NEW.cancelled) EXECUTE FUNCTION check_lesson_day();
