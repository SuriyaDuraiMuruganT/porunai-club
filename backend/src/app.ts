import path from "node:path";
import express from "express";
import cors from "cors";
import { query } from "./db";
import { initDatabase } from "./db/init";
import { requireStaff, requireSuperAdmin } from "./middleware/staffAuth";
import { ensureBootstrapAdmin } from "./services/bootstrapAdmin";
import { authRouter } from "./routes/auth";
import { bookingEngineRouter } from "./routes/bookingEngine";
import { homeCmsRouter } from "./routes/homeCms";
import { turfAdminRouter } from "./routes/turfAdmin";
import { coworkingCmsRouter } from "./routes/coworkingCms";
import { banquetCmsRouter } from "./routes/banquetCms";
import { cmsRouter } from "./routes/cms";
import { facilitiesRouter } from "./routes/facilities";
import { staffRouter } from "./routes/staff";
import { financeRouter } from "./routes/finance";
import { bookingsRouter } from "./routes/bookings";
import { poolRouter } from "./routes/pool";
import { UPLOADS_DIR } from "./paths";

export const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  })
);
app.use(
  express.json({
    limit: "80mb",
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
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
    const dbCheck = await query<{ db_name: string }>("SELECT current_database() AS db_name");
    res.json({ ok: true, database: dbCheck.rows[0]?.db_name });
  } catch (err) {
    console.error("Health check failed:", err);
    res.status(500).json({ ok: false, error: "Database connection failed" });
  }
});

app.use("/api/auth", authRouter);
app.use("/api", homeCmsRouter);
app.use("/api", bookingEngineRouter);
app.use("/api", turfAdminRouter);
app.use("/api", coworkingCmsRouter);
app.use("/api", banquetCmsRouter);
app.use(cmsRouter);
app.use(facilitiesRouter);
app.use(staffRouter);
app.use(financeRouter);
app.use(bookingsRouter);
app.use(poolRouter);

void initDatabase()
  .then(() => ensureBootstrapAdmin())
  .catch((err) => console.error("initDatabase error:", err));
