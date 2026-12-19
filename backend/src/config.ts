import path from "node:path";
import dotenv from "dotenv";

// Load .env before any module reads process.env at import time.
dotenv.config({
  path: path.resolve(process.cwd(), process.env.APP_ENV === "test" ? ".env.test" : ".env"),
});

/**
 * Central place for secrets. In production a missing secret is a startup
 * error instead of silently falling back to a value that is public in the repo.
 */
const isProd = process.env.NODE_ENV === "production";

export function requireSecret(name: string, devFallback: string): string {
  const value = process.env[name];
  if (value && value.trim()) return value;
  if (isProd) {
    throw new Error(`Missing required environment variable ${name} (required when NODE_ENV=production).`);
  }
  return devFallback;
}
