import path from "node:path";
import dotenv from "dotenv";
import { BACKEND_ROOT } from "./paths";

// Load .env before any module reads process.env at import time.
// Real environment variables win; this only fills the gaps from backend/.env.
dotenv.config({ path: path.join(BACKEND_ROOT, ".env") });

/**
 * Central place for secrets. In production a missing secret is a startup
 * error instead of silently falling back to a value that is public in the repo.
 */
const isProd = process.env.NODE_ENV === "production";

export const isProduction = isProd;

/** True when the Razorpay API keys are present (online payments can run). */
export function razorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim());
}

/**
 * Online payments are only allowed to run without real keys on a developer machine
 * (test-mode fallback). In production, missing keys mean "online payment is off", never "free".
 */
export function allowTestPayments(): boolean {
  return !isProd && !razorpayConfigured();
}

export function requireSecret(name: string, devFallback: string): string {
  const value = process.env[name];
  if (value && value.trim()) return value;
  if (isProd) {
    throw new Error(`Missing required environment variable ${name} (required when NODE_ENV=production).`);
  }
  return devFallback;
}
