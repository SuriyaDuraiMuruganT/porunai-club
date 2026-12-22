import type { NextFunction, Request, Response } from "express";
import { query } from "../db";

/**
 * Server-side staff checks that run after the sign-in check:
 *  1. the account must still exist and be Active (a suspended person is locked out within
 *     CACHE_MS, not after the 12-hour token expires), and
 *  2. module permissions are enforced (until now they only hid buttons in the admin screens).
 */
const CACHE_MS = 30_000;
const cache = new Map<string, { at: number; rec: StaffRecord | null }>();

interface StaffRecord {
  role: string;
  status: string;
  permissions: Record<string, boolean>;
}

export function clearStaffCache(): void {
  cache.clear();
}

async function loadStaff(id: number): Promise<StaffRecord | null> {
  const key = String(id);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.rec;
  const { rows } = await query<{ role: string; status: string; permissions_json: Record<string, boolean> | null }>(
    `SELECT role, status, permissions_json FROM staff_users WHERE id = $1`,
    [id]
  );
  const rec = rows[0] ? { role: rows[0].role, status: rows[0].status, permissions: rows[0].permissions_json ?? {} } : null;
  cache.set(key, { at: Date.now(), rec });
  return rec;
}

/**
 * Which admin module a request belongs to, or null when any active staff member may use it.
 * Module names match the permission keys of the admin sidebar (turf, pool, cowork, banquet, cms, finance...).
 * Kept deliberately conservative: shared tools (walk-in desk, gate scan, uploads, coupons) stay open
 * to all active staff so nobody loses a feature they use today.
 */
export function moduleForRequest(method: string, rawPath: string): string | null {
  // Express matches routes case-insensitively and ignores repeated slashes, so match the same way
  // (otherwise /POOL/... or //pool/... would reach the router but skip this check).
  const path = rawPath.toLowerCase().replace(/\/{2,}/g, "/");
  if (/^\/admin\/turf(\/|$)/.test(path)) return "turf";
  if (/^\/admin\/(cms\/)?coworking(\/|$)/.test(path) || /^\/cms\/coworking\//.test(path)) return "cowork";
  if (/^\/admin\/(cms\/)?banquet(\/|$)/.test(path)) return "banquet";
  if (/^\/pool(\/|$)/.test(path)) return "pool";
  if (/^\/finance(\/|$)/.test(path)) return "finance";
  if (/^\/admin\/(testimonials|subscribers|tv)(\/|$)/.test(path)) return "cms";
  if (method.toUpperCase() !== "GET" && (/^\/cms(\/|$)/.test(path) || /^\/facilities(\/|$)/.test(path))) return "cms";
  return null;
}

/** Strict mode: a permission must be explicitly `true`. Default mirrors the admin screens: only `false` blocks. */
const strict = () => process.env.STRICT_PERMISSIONS === "true";

/** Module (permission key) that owns a booking's service. */
export function moduleForService(serviceSlug: string): string | null {
  const m: Record<string, string> = { turf: "turf", pool: "pool", coworking: "cowork", banquet: "banquet" };
  return m[String(serviceSlug || "").toLowerCase()] ?? null;
}

export type StaffCheck = { ok: true } | { ok: false; status: number; error: string };

/**
 * The one place that decides whether a staff identity may act: the account must still exist and be
 * Active, and (unless Super Admin) the module permission must allow it. Also used by routes that are
 * public for customers but accept staff too (booking cancel).
 */
export async function checkStaffAccess(
  staff: { id: string; role: string; name: string },
  mod: string | null
): Promise<StaffCheck> {
  if (staff.id === "super-admin-key") return { ok: true };
  const rec = await loadStaff(Number(staff.id));
  if (!rec || rec.status !== "Active") return { ok: false, status: 401, error: "This staff account is not active." };
  staff.role = rec.role; // trust the database, not the role written in an old token
  if (rec.role !== "Super Admin" && mod) {
    const allowed = strict() ? rec.permissions[mod] === true : rec.permissions[mod] !== false;
    if (!allowed) return { ok: false, status: 403, error: `You do not have access to the ${mod} module.` };
  }
  return { ok: true };
}

export async function enforceStaffAccess(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const staff = req.staff;
    if (!staff) {
      res.status(401).json({ error: "Staff sign-in required" });
      return;
    }
    if (staff.id === "super-admin-key") {
      // Break-glass key: allowed everywhere but always leaves a trace in the logs.
      console.warn(`[admin-key] ${req.method} ${req.originalUrl.split("?")[0]}`);
      next();
      return;
    }
    const check = await checkStaffAccess(staff, moduleForRequest(req.method, req.path));
    if (!check.ok) {
      res.status(check.status).json({ error: check.error });
      return;
    }
    next();
  } catch (err) {
    console.error("[staff-access] check failed:", (err as Error).message);
    res.status(503).json({ error: "Could not verify your account right now. Please try again." });
  }
}
