import { z } from "zod";

// Schemas are "loose": the fields we know are checked (type and size), extra fields are kept.
// That keeps today's frontend working while rejecting wrong types and oversized values.

const optStr = (max: number) => z.string().max(max).nullish();

export const sendOtpBody = z.looseObject({
  phone: optStr(32),
  whatsapp_phone: optStr(32),
  full_name: optStr(140),
});

export const verifyOtpBody = z.looseObject({
  phone: optStr(32),
  whatsapp_phone: optStr(32),
  otp: z.union([z.string().max(12), z.number()]),
  full_name: optStr(140),
});

export const staffLoginBody = z.looseObject({
  identifier: z.string().min(1).max(64),
  password: z.string().min(1).max(200),
});

export const createStaffBody = z.looseObject({
  staff_code: z.string().min(2).max(32),
  full_name: z.string().min(2).max(120),
  username: z.string().min(3).max(64).regex(/^[A-Za-z0-9._-]+$/, "letters, numbers, . _ - only"),
  password: z.string().min(10, "at least 10 characters").max(200),
  role: z.string().min(2).max(64),
  status: z.string().max(24).optional(),
  permissions_json: z.record(z.string(), z.boolean()).optional(),
});

export const couponValidateBody = z.looseObject({
  code: z.string().min(1).max(48),
  service_slug: optStr(32),
  subtotal: z.coerce.number().min(0).max(10_000_000).optional(),
});

export const initiateBookingBody = z.looseObject({
  service_slug: optStr(32),
  payment_method: optStr(24),
  customer_name: optStr(140),
  customer_phone: optStr(32),
  customer_email: optStr(160),
  sport_slug: optStr(32),
  team_name: optStr(140),
  booking_notes: optStr(1000),
  coupon_code: optStr(48),
  slots: z.array(z.looseObject({})).max(24).optional(),
});

export const subscribeBody = z.looseObject({ contact: z.string().min(1).max(160) });

export const poolPricingBody = z.looseObject({
  base_rate: z.coerce.number().min(0).max(1_000_000).optional(),
  peak_rate: z.coerce.number().min(0).max(1_000_000).optional(),
  pass_rate: z.coerce.number().min(0).max(1_000_000).optional(),
  gst_mode: z.string().max(16).optional(),
  gst_percent: z.coerce.number().min(0).max(100).optional(),
});

export const academyBlockBody = z.looseObject({
  batch_name: z.string().min(1).max(80),
  days_pattern: z.string().max(80),
  start_time: z.string().max(16),
  end_time: z.string().max(16),
  lanes: z.union([z.string().max(40), z.number()]),
});

export const registerBody = z.looseObject({
  phone: z.string().min(8).max(32),
  full_name: z.string().min(2).max(140),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const loginBody = z.looseObject({
  phone: z.string().min(8).max(32),
  password: z.string().min(1).max(128),
});
