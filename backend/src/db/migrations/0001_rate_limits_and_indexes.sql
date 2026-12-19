-- Phase 2: shared rate-limit counters (works on one server or many) and missing indexes.

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket VARCHAR(200) PRIMARY KEY,
  hits INT NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits (window_start);

-- Foreign keys / hot lookups that had no index.
CREATE INDEX IF NOT EXISTS idx_booking_slots_booking_id ON booking_slots (booking_id);
CREATE INDEX IF NOT EXISTS idx_service_bookings_user ON service_bookings (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_service_bookings_pending_expiry
  ON service_bookings (expires_at) WHERE booking_status IN ('PENDING', 'PENDING_PAYMENT');
CREATE INDEX IF NOT EXISTS idx_otp_verifications_phone ON otp_verifications (whatsapp_phone, created_at DESC);
