import type { NextFunction, Request, RequestHandler, Response } from "express";
import { query } from "../db";

/**
 * Rate limiting that keeps its counters in PostgreSQL, so the limits are shared by every
 * server instance and survive restarts (an in-memory counter would not on several servers).
 * If the database cannot be reached the request is let through (the route itself needs the
 * database anyway), and the problem is logged.
 */
export interface RateLimitOptions {
  /** Short name for the bucket, e.g. "otp-send-phone". */
  name: string;
  /** Maximum requests allowed in the window. */
  limit: number;
  windowSec: number;
  /** Returns the thing being limited (IP, phone...). Return null to skip this limiter. */
  key: (req: Request) => string | null;
  message?: string;
}

export function clientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

/** Last 10 digits of a phone number found in the body, or null. */
export function phoneKey(req: Request): string | null {
  const raw = String(req.body?.phone ?? req.body?.whatsapp_phone ?? req.body?.customer_phone ?? "");
  const digits = raw.replace(/\D/g, "").slice(-10);
  return digits.length === 10 ? digits : null;
}

/** Counts one hit. Returns how many seconds to wait when over the limit, else 0. */
export async function consumeRateLimit(bucket: string, limit: number, windowSec: number): Promise<number> {
  const { rows } = await query<{ hits: number; age: number }>(
    `INSERT INTO rate_limits AS r (bucket, hits, window_start) VALUES ($1, 1, NOW())
     ON CONFLICT (bucket) DO UPDATE SET
       hits = CASE WHEN r.window_start < NOW() - make_interval(secs => $2) THEN 1 ELSE r.hits + 1 END,
       window_start = CASE WHEN r.window_start < NOW() - make_interval(secs => $2) THEN NOW() ELSE r.window_start END
     RETURNING hits, EXTRACT(EPOCH FROM (NOW() - window_start))::float AS age`,
    [bucket, windowSec]
  );
  const row = rows[0];
  if (row && row.hits > limit) return Math.max(1, Math.ceil(windowSec - row.age));
  // Tidy old counters now and then (about 1 call in 200).
  if (Math.random() < 0.005) {
    void query(`DELETE FROM rate_limits WHERE window_start < NOW() - INTERVAL '1 day'`).catch(() => {});
  }
  return 0;
}

export function rateLimit(opts: RateLimitOptions): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const k = opts.key(req);
      if (k) {
        const wait = await consumeRateLimit(`${opts.name}:${k}`, opts.limit, opts.windowSec);
        if (wait > 0) {
          res.setHeader("Retry-After", String(wait));
          res.status(429).json({
            error: opts.message || "Too many attempts. Please wait a little and try again.",
            retry_after_seconds: wait,
          });
          return;
        }
      }
    } catch (err) {
      console.error(`[rate-limit:${opts.name}] check failed, letting the request through:`, (err as Error).message);
    }
    next();
  };
}
