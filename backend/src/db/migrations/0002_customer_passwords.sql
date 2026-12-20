-- Customers can sign in with mobile number + password (the one-time code login stays in the code, switched off in the screen).
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT NULL;
