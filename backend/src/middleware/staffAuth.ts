import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { requireSecret } from "../config";

export interface StaffTokenPayload {
  sub: string; // staff_users.id
  role: string;
  name: string;
  iat: number;
  exp: number;
}

// Separate signing key from customer sessions so a customer token can never act as a staff token.
const STAFF_KEY = () =>
  `staff:${requireSecret("JWT_SECRET", requireSecret("OTP_HMAC_SECRET", "porunai-dev-otp-secret"))}`;

const b64 = (input: Buffer | string) =>
  Buffer.from(input).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

function sign(data: string): string {
  return b64(crypto.createHmac("sha256", STAFF_KEY()).update(data).digest());
}

export function signStaffToken(
  user: { id: string | number; role: string; full_name: string },
  ttlSeconds = 60 * 60 * 12
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64(
    JSON.stringify({ sub: String(user.id), role: user.role, name: user.full_name, iat: now, exp: now + ttlSeconds })
  );
  return `${header}.${body}.${sign(`${header}.${body}`)}`;
}

export function verifyStaffToken(token: string): StaffTokenPayload | null {
  try {
    const [header, body, sig] = token.split(".");
    if (!header || !body || !sig) return null;
    const expected = sign(`${header}.${body}`);
    const a = Buffer.from(sig);
    const e = Buffer.from(expected);
    if (a.length !== e.length || !crypto.timingSafeEqual(a, e)) return null;
    const padded = body.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(Buffer.from(padded, "base64").toString("utf8")) as StaffTokenPayload;
    if (!payload.sub || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

declare module "express-serve-static-core" {
  interface Request {
    staff?: { id: string; role: string; name: string };
  }
}

/** Returns the staff identity on the request (admin key or staff Bearer token), or null. Never responds. */
export function getStaffFromRequest(req: Request): { id: string; role: string; name: string } | null {
  const adminKey = process.env.SUPER_ADMIN_KEY;
  const providedKey = req.headers["x-admin-key"];
  if (adminKey && typeof providedKey === "string" && safeEqual(providedKey, adminKey)) {
    return { id: "super-admin-key", role: "Super Admin", name: "Admin Key" };
  }
  const auth = req.headers.authorization;
  const token = auth && auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const payload = token ? verifyStaffToken(token) : null;
  return payload ? { id: payload.sub, role: payload.role, name: payload.name } : null;
}

/** Requires a signed-in staff member (Bearer token) or the SUPER_ADMIN_KEY in the x-admin-key header. */
export function requireStaff(req: Request, res: Response, next: NextFunction): void {
  // The global /api guard already resolved the identity (and enforceStaffAccess replaced the
  // token's role with the database role). Do not re-read the token and overwrite that.
  if (req.staff) {
    next();
    return;
  }
  const staff = getStaffFromRequest(req);
  if (!staff) {
    res.status(401).json({ error: "Staff sign-in required" });
    return;
  }
  req.staff = staff;
  next();
}

export function requireSuperAdmin(req: Request, res: Response, next: NextFunction): void {
  requireStaff(req, res, () => {
    if (req.staff?.role !== "Super Admin") {
      res.status(403).json({ error: "Super Admin only" });
      return;
    }
    next();
  });
}
