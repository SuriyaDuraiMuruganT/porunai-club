-- Customers can sign in with Google. A Google account has no mobile number, so the number may now be empty.
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub_unique ON users (google_sub) WHERE google_sub IS NOT NULL;
ALTER TABLE users ALTER COLUMN whatsapp_phone DROP NOT NULL;
