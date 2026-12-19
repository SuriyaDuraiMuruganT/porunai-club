import { Router } from "express";
import { query } from "../db";

/** Simple bookings, split-bill sessions and open spots. */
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

// Idempotent Split-Bill Creation
router.post("/api/splits", async (req, res) => {
  try {
    const {
      idempotency_key,
      sport = "football",
      total_fee,
      player_count,
      paid_count = 0,
    } = req.body ?? {};

    if (
      typeof idempotency_key !== "string" || !idempotency_key || idempotency_key.length > 100 ||
      typeof sport !== "string" || sport.length > 40 ||
      typeof total_fee !== "number" || !Number.isFinite(total_fee) || total_fee < 0 || total_fee > 1_000_000 ||
      !Number.isInteger(player_count) || player_count < 1 || player_count > 50 ||
      !Number.isInteger(paid_count) || paid_count < 0 || paid_count > player_count
    ) {
      res.status(400).json({ error: "Invalid split payload" });
      return;
    }

    const exact_share = Number((total_fee / player_count).toFixed(2));
    const rounded_share = Math.ceil(total_fee / player_count);

    const { rows } = await query(
      `INSERT INTO turf_splits (idempotency_key, sport, total_fee, player_count, exact_share, rounded_share, paid_count)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (idempotency_key) DO UPDATE SET paid_count = EXCLUDED.paid_count
       RETURNING *`,
      [idempotency_key, sport, total_fee, player_count, exact_share, rounded_share, paid_count]
    );

    res.status(201).json({ split: rows[0] });
  } catch (err) {
    console.error("POST /api/splits failed:", err);
    res.status(500).json({ error: "Failed to save split" });
  }
});

// Open Spots List + Idempotent Create + Atomic Conditional Join
router.get("/api/open-spots", async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT * FROM turf_open_spots ORDER BY created_at DESC LIMIT 50`
    );
    res.json({ spots: rows });
  } catch (err) {
    console.error("GET /api/open-spots failed:", err);
    res.status(500).json({ error: "Failed to fetch open spots" });
  }
});

router.post("/api/open-spots", async (req, res) => {
  try {
    const {
      idempotency_key,
      match_title,
      sport,
      host_name,
      time_slot,
      per_head_fee,
      needed_role,
      skill_level = "Intermediate",
      spots_open = 1,
      note = "",
    } = req.body ?? {};

    const short = (v: unknown, max: number) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
    if (!short(match_title, 120) || !short(sport, 40) || !short(host_name, 80) || !short(needed_role, 60)) {
      res.status(400).json({ error: "Missing or invalid open-spot fields" });
      return;
    }
    if (
      (per_head_fee !== undefined && per_head_fee !== null && (typeof per_head_fee !== "number" || !Number.isFinite(per_head_fee) || per_head_fee < 0 || per_head_fee > 100_000)) ||
      !Number.isInteger(spots_open) || spots_open < 1 || spots_open > 50 ||
      typeof note !== "string" || note.length > 500 ||
      typeof skill_level !== "string" || skill_level.length > 40 ||
      (time_slot !== undefined && time_slot !== null && (typeof time_slot !== "string" || time_slot.length > 80)) ||
      (idempotency_key !== undefined && idempotency_key !== null && (typeof idempotency_key !== "string" || idempotency_key.length > 100))
    ) {
      res.status(400).json({ error: "Invalid open-spot values" });
      return;
    }

    const key = idempotency_key || `spot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const { rows } = await query(
      `INSERT INTO turf_open_spots (idempotency_key, match_title, sport, host_name, time_slot, per_head_fee, needed_role, skill_level, spots_open, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (idempotency_key) DO NOTHING
       RETURNING *`,
      [key, match_title, sport, host_name, time_slot, per_head_fee, needed_role, skill_level, spots_open, note]
    );

    if (rows.length === 0) {
      const existing = await query(`SELECT * FROM turf_open_spots WHERE idempotency_key = $1 LIMIT 1`, [key]);
      res.status(200).json({ spot: existing.rows[0] });
      return;
    }

    res.status(201).json({ spot: rows[0] });
  } catch (err) {
    console.error("POST /api/open-spots failed:", err);
    res.status(500).json({ error: "Failed to create open spot" });
  }
});

router.post("/api/open-spots/:id/join", async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      `UPDATE turf_open_spots
       SET spots_open = spots_open - 1
       WHERE id = $1 AND spots_open > 0
       RETURNING *`,
      [id]
    );

    if (rows.length === 0) {
      const exists = await query(`SELECT id, spots_open FROM turf_open_spots WHERE id = $1 LIMIT 1`, [id]);
      if (exists.rows.length === 0) {
        res.status(404).json({ error: "Open spot not found" });
        return;
      }
      res.status(409).json({ error: "That last spot was just claimed by another player." });
      return;
    }

    res.json({ spot: rows[0] });
  } catch (err) {
    console.error("POST /api/open-spots/:id/join failed:", err);
    res.status(500).json({ error: "Failed to reserve spot" });
  }
});
