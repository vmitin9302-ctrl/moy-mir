-- Only aggregate event kinds and timestamps. The runtime keeps INSERT-only
-- privileges on audit itself. No account, target id, login or free-form event
-- leaves the view. Limit the scan using the existing descending primary key.
CREATE VIEW platform_events WITH (security_barrier=true) AS
  SELECT occurred,
    CASE
      WHEN event IN ('activate','activate.mfa') THEN 'activation'
      WHEN event IN ('login','login.mfa') THEN 'login'
      WHEN event IN ('logout','logout-all') THEN 'logout'
      WHEN event IN ('password','mfa') THEN 'account'
      WHEN event IN ('activate.failed','login.failed','password.failed','family.failed') THEN 'refused'
      WHEN event='mfa.failed' THEN 'factor'
      WHEN event ~ '^admin\.rejected\.(400|403|409)$' THEN 'rejected'
      WHEN event ~ '^admin\.school\.[0-9]+$' THEN 'school'
      WHEN event ~ '^admin\.(class|pupil)\.[0-9]+$' THEN 'roster'
      WHEN event ~ '^admin\.(invite|reissue|account)\.[0-9]+$' THEN 'access'
    END AS kind
  FROM audit WHERE EXISTS (
    SELECT 1 FROM accounts a
    WHERE a.id = nullif(current_setting('mm.account',true),'')::int
      AND a.active AND a.role='admin' AND a.totp_secret IS NOT NULL
  ) AND (event IN ('activate','activate.mfa','login','login.mfa','logout','logout-all','password','mfa',
                   'activate.failed','login.failed','password.failed','family.failed','mfa.failed')
         OR event ~ '^admin\.(school|class|pupil|invite|reissue|account|rejected)\.[0-9]+$')
  ORDER BY id DESC LIMIT 80;

REVOKE ALL ON platform_events FROM PUBLIC;
GRANT SELECT ON platform_events TO @runtime;
