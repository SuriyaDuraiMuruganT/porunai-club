import { Router } from "express";
import { query } from "../db";

/** Simple bookings list. */
export const bookingsRouter = Router();
const router = bookingsRouter;

// Bookings & Live Activity
router.get("/api/bookings", async (_req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM bookings ORDER BY created_at DESC LIMIT 100`);
    res.json({ bookings: rows });
  } catch (err) {
    console.error("GET /api/bookings failed:", err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// NOTE: the old public POST /api/bookings was removed (it let anyone create "Confirmed" bookings
// with any amount). Bookings are created only through /api/bookings/initiate and the admin desk.
