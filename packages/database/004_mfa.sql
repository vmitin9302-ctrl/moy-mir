ALTER TABLE accounts ADD COLUMN totp_secret text, ADD COLUMN totp_last integer;
GRANT UPDATE(totp_secret,totp_last) ON accounts TO @runtime;
ALTER TABLE sessions ADD COLUMN verified boolean NOT NULL DEFAULT false;
GRANT INSERT(verified) ON sessions TO @runtime;
