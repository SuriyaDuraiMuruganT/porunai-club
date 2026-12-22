import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { query } from "./db";
import { requireStaff, requireSuperAdmin } from "./middleware/staffAuth";
import { enforceStaffAccess } from "./middleware/staffAccess";
import { clientIp, phoneKey, rateLimit } from "./middleware/rateLimit";
import { validateBody } from "./middleware/validate";
import {
  academyBlockBody, couponValidateBody, createStaffBody, initiateBookingBody, poolPricingBody,
  loginBody, registerBody, sendOtpBody, staffLoginBody, subscribeBody, verifyOtpBody,
} from "./validation/schemas";
import { runMigrations } from "./db/migrate";
import { ensureBootstrapAdmin } from "./services/bootstrapAdmin";
import { authRouter } from "./routes/auth";
import { bookingEngineRouter } from "./routes/bookingEngine";
import { homeCmsRouter } from "./routes/homeCms";
import { turfAdminRouter } from "./routes/turfAdmin";
import { coworkingCmsRouter } from "./routes/coworkingCms";
import { banquetCmsRouter } from "./routes/banquetCms";
import { cmsRouter } from "./routes/cms";
import { tvRouter } from "./routes/tv";
import { facilitiesRouter } from "./routes/facilities";
import { staffRouter } from "./routes/staff";
import { financeRouter } from "./routes/finance";
import { bookingsRouter } from "./routes/bookings";
import { poolRouter } from "./routes/pool";
import { UPLOADS_DIR } from "./paths";

export const app = express();
export default app; // Vercel picks src/app.ts as the entry file and needs a default export
app.disable("x-powered-by");

// Behind nginx / a load balancer the visitor's real address comes from X-Forwarded-For.
// Set TRUST_PROXY to the number of proxies in front (e.g. 1), "loopback", or "true". Off by default,
// because trusting it without a proxy lets anyone fake their IP and dodge the rate limits.
const trustProxy = process.env.TRUST_PROXY?.trim();
if (trustProxy) {
  app.set("trust proxy", trustProxy === "true" ? true : /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
}
// Safe default headers on API responses (the Next.js pages set their own in next.config.ts).
app.use("/api", helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false, crossOriginOpenerPolicy: false }));

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  })
);
// ---- Default-deny access control.
// Every /api route needs a staff sign-in UNLESS it is on this short public list.
// A new route is therefore private until someone deliberately adds it here.
// (Customer-session routes such as /auth/me or booking cancel are listed because they
// check the customer's own session inside the handler.)
type PublicRule = [method: string, path: RegExp];
export const PUBLIC_API_ROUTES: PublicRule[] = [
  ["GET", /^\/health$/],
  // Public website content
  ["GET", /^\/cms(\/[^/]+(\/[^/]+)?)?$/],
  ["GET", /^\/facilities$/],
  ["GET", /^\/tv$/], // lobby screen: availability only, no customer details
  ["GET", /^\/testimonials$/],
  ["GET", /^\/pool\/(cms|slots|pricing)$/],
  ["GET", /^\/turf\/(availability|calendar|cms)$/],
  ["GET", /^\/services\/[^/]+\/slots$/],
  ["GET", /^\/integrations\/playspots\/availability$/],
  ["GET", /^\/(coworking|banquet)\/availability$/],
  // Customer sign-in and own data (the handler checks the customer session)
  ["GET", /^\/auth\/(me|check-handle)$/],
  ["POST", /^\/auth\/(send-otp|verify-otp|whatsapp\/send-otp|whatsapp\/verify-otp|complete-profile|logout|login|register|google)$/],
  ["GET", /^\/users\/me\/bookings$/],
  ["POST", /^\/bookings\/[^/]+\/cancel$/],
  ["GET", /^\/bookings\/[^/]+\/invoice$/], // handler allows the booking's owner or permitted staff
  // Staff sign-in itself
  ["POST", /^\/staff\/login$/],
  // Booking and payment flow
  ["POST", /^\/coupons\/validate$/],
  ["POST", /^\/turf\/calculate-price$/],
  ["POST", /^\/bookings\/(initiate|release-lock)$/],
  ["POST", /^\/payments\/razorpay\/verify$/],
  // Signed webhooks (the handler verifies the signature)
  ["POST", /^\/webhooks\/(razorpay|playspots)$/],
  // Public forms and community features
  ["POST", /^\/club-updates\/subscribe$/],
  ["POST", /^\/(coworking|banquet)\/enquiry$/],
];

app.use("/api", (req, res, next) => {
  const method = req.method === "HEAD" ? "GET" : req.method;
  const isPublic = PUBLIC_API_ROUTES.some(([m, re]) => m === method && re.test(req.path));
  if (isPublic) return next();
  return requireStaff(req, res, () => void enforceStaffAccess(req, res, next));
});

// Small JSON bodies everywhere; the big limit is only for the staff-only media upload.
// (The guard above already rejected anonymous callers, so nobody unsigned can send large bodies.)
const keepRawBody = (req: unknown, _res: unknown, buf: Buffer) => {
  (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
};
const jsonSmall = express.json({ limit: "1mb", verify: keepRawBody });
const jsonUpload = express.json({ limit: "80mb", verify: keepRawBody });
app.use((req, res, next) =>
  (req.path === "/api/admin/upload" ? jsonUpload : jsonSmall)(req, res, next)
);
app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    },
  })
);

// ---- Database setup. Creates tables and starting content when missing (first run).
// API calls wait for it while the tables don't exist yet, so the very first page load
// doesn't hit "relation does not exist" errors.
// AUTO_MIGRATE=false lets a private-server deploy run `npm run migrate` once instead
// (recommended in production, so starting several copies never races on the schema).
const autoMigrate = process.env.AUTO_MIGRATE !== "false";
let setupDone = false;
let setupRunning = false;
// A failed run (e.g. the database timed out on a cold start) is retried by the next API call,
// so the first admin is still created once the database answers.
const runSetup = () => {
  setupRunning = true;
  return (autoMigrate ? runMigrations().then(() => undefined) : Promise.resolve())
    .then(() => ensureBootstrapAdmin())
    .then(() => {
      setupDone = true;
    })
    .catch((err) => console.error("database setup error:", err))
    .finally(() => {
      setupRunning = false;
    });
};
let setup = runSetup();
app.use("/api", async (_req, _res, next) => {
  if (!setupDone) {
    if (!setupRunning) setup = runSetup();
    try {
      const probe = await query<{ t: string | null }>("SELECT to_regclass('public.cms_sections') AS t");
      if (!probe.rows[0]?.t) await setup;
    } catch {
      // Database unreachable: let the route report its own error.
    }
  }
  next();
});

// ---- Access control: everything under /api/admin, plus every staff-only or write route, needs a staff sign-in.
app.use("/api/admin", requireStaff);
app.get("/api/staff", requireSuperAdmin); // staff list: Super Admin only
app.post("/api/staff", requireSuperAdmin); // creating accounts: Super Admin only
app.get("/api/staff/me", requireStaff);
app.get("/api/finance", requireStaff);
app.get("/api/bookings", requireStaff);
app.put("/api/cms/:pageKey/:sectionKey", requireStaff);
app.patch("/api/cms/:pageKey/:sectionKey/visibility", requireStaff);
app.put("/api/facilities/:id", requireStaff);
app.put("/api/pool/cms/:sectionKey", requireStaff);
app.post("/api/pool/academy-blocks", requireStaff);
app.put("/api/pool/pricing", requireStaff);
app.get("/api/pool/bookings", requireStaff);
app.post("/api/pool/bookings/:token/verify-qr", requireStaff);
app.get("/api/pool/members", requireStaff);
app.get("/api/pool/ledger", requireStaff);
app.post("/api/pool/ledger", requireStaff);
app.get("/api/gate/lookup", requireStaff);
app.post("/api/gate/check-in", requireStaff);
app.post("/api/qr/verify", requireStaff);
// The public turf endpoints accept ?admin=1 for draft previews; only honour it for signed-in staff.
app.use("/api/turf", (req, res, next) => {
  const flag = String(req.query.admin ?? "");
  if (flag === "1" || flag === "true") return requireStaff(req, res, next);
  next();
});


app.get("/api/health", async (_req, res) => {
  try {
    await query("SELECT 1");
    res.json({ ok: true });
  } catch (err) {
    console.error("Health check failed:", err);
    res.status(500).json({ ok: false, error: "Database connection failed" });
  }
});

// ---- Abuse protection and input checks (counters live in PostgreSQL, so they are shared by all servers).
const byIp = (req: express.Request) => clientIp(req);
const HOUR = 3600;
const sendOtpPaths = ["/api/auth/send-otp", "/api/auth/whatsapp/send-otp"];
const verifyOtpPaths = ["/api/auth/verify-otp", "/api/auth/whatsapp/verify-otp"];

app.post(
  sendOtpPaths,
  validateBody(sendOtpBody),
  rateLimit({ name: "otp-send-ip", limit: 20, windowSec: HOUR, key: byIp }),
  rateLimit({
    name: "otp-send-phone", limit: 5, windowSec: HOUR, key: phoneKey,
    message: "Too many codes were requested for this number. Please try again in a while.",
  })
);
// A resend does not reset these: guessing is capped per phone number, not per code.
app.post(
  verifyOtpPaths,
  validateBody(verifyOtpBody),
  rateLimit({ name: "otp-verify-ip", limit: 60, windowSec: 15 * 60, key: byIp }),
  rateLimit({
    name: "otp-verify-phone", limit: 10, windowSec: 15 * 60, key: phoneKey,
    message: "Too many wrong codes. Please wait 15 minutes and request a new code.",
  })
);
// Mobile + password sign-in: limits per address and per number stop password guessing and mass sign-ups.
app.post(
  "/api/auth/login",
  validateBody(loginBody),
  rateLimit({ name: "login-ip", limit: 40, windowSec: 15 * 60, key: byIp }),
  rateLimit({
    name: "login-phone", limit: 8, windowSec: 15 * 60, key: phoneKey,
    message: "Too many sign-in attempts for this number. Please wait 15 minutes.",
  })
);
app.post(
  "/api/auth/register",
  validateBody(registerBody),
  rateLimit({ name: "register-ip", limit: 10, windowSec: HOUR, key: byIp }),
  rateLimit({ name: "register-phone", limit: 5, windowSec: HOUR, key: phoneKey })
);
app.post("/api/auth/google", rateLimit({ name: "google-ip", limit: 40, windowSec: 15 * 60, key: byIp }));
app.post(
  "/api/staff/login",
  validateBody(staffLoginBody),
  rateLimit({ name: "staff-login-ip", limit: 30, windowSec: 15 * 60, key: byIp }),
  rateLimit({
    name: "staff-login-user", limit: 8, windowSec: 15 * 60,
    key: (req) => String(req.body?.identifier || "").toLowerCase().slice(0, 64) || null,
    message: "Too many sign-in attempts. Please wait 15 minutes.",
  })
);
app.post("/api/staff", validateBody(createStaffBody));
app.post("/api/coupons/validate", validateBody(couponValidateBody), rateLimit({ name: "coupon-ip", limit: 60, windowSec: 600, key: byIp }));
app.post(
  "/api/bookings/initiate",
  validateBody(initiateBookingBody),
  rateLimit({ name: "initiate-ip", limit: 30, windowSec: 600, key: byIp }),
  rateLimit({ name: "initiate-phone", limit: 10, windowSec: 600, key: phoneKey })
);
app.post("/api/bookings/:id/cancel", rateLimit({ name: "cancel-ip", limit: 20, windowSec: 600, key: byIp }));
app.post("/api/club-updates/subscribe", validateBody(subscribeBody), rateLimit({ name: "subscribe-ip", limit: 10, windowSec: HOUR, key: byIp }));
app.post(["/api/coworking/enquiry", "/api/banquet/enquiry"], rateLimit({ name: "enquiry-ip", limit: 10, windowSec: HOUR, key: byIp }));
app.put("/api/pool/pricing", validateBody(poolPricingBody));
app.post("/api/pool/academy-blocks", validateBody(academyBlockBody));

app.use("/api/auth", authRouter);
app.use("/api", homeCmsRouter);
app.use("/api", bookingEngineRouter);
app.use("/api", turfAdminRouter);
app.use("/api", coworkingCmsRouter);
app.use("/api", banquetCmsRouter);
app.use(cmsRouter);
app.use("/api", tvRouter);
app.use(facilitiesRouter);
app.use(staffRouter);
app.use(financeRouter);
app.use(bookingsRouter);
app.use(poolRouter);

