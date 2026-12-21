-- Test accounts: real customer rows that book without paying and ignore the booking limits,
-- and that no cleanup can delete.
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_test_account BOOLEAN NOT NULL DEFAULT FALSE;

-- A DELETE that matches a test account simply skips that row (no error), so bulk cleanups stay safe.
CREATE OR REPLACE FUNCTION keep_test_accounts() RETURNS trigger AS $$
BEGIN
  IF OLD.is_test_account THEN
    RETURN NULL;
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_keep_test_accounts ON users;
CREATE TRIGGER trg_keep_test_accounts BEFORE DELETE ON users
  FOR EACH ROW EXECUTE FUNCTION keep_test_accounts();
