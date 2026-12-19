import { Router } from "express";
import { query } from "../db";
import { signStaffToken } from "../middleware/staffAuth";
import { hashPassword, verifyPassword } from "../services/passwords";

/** Staff accounts: list, create, profile and login. */
export const staffRouter = Router();
const router = staffRouter;

// Staff RBAC
router.get("/api/staff", async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, staff_code, full_name, username, role, status, permissions_json, created_at
       FROM staff_users
       ORDER BY id DESC`
    );
    res.json({ staff: rows });
  } catch (err) {
    console.error("GET /api/staff failed:", err);
    res.status(500).json({ error: "Failed to fetch staff" });
  }
});

router.post("/api/staff", async (req, res) => {
  try {
    const { staff_code, full_name, username, password, role, status = "Active", permissions_json = {} } = req.body ?? {};
    if (!staff_code || !full_name || !username || !password || !role) {
      res.status(400).json({ error: "Missing required staff fields" });
      return;
    }
    const password_hash = hashPassword(password);
    const { rows } = await query(
      `INSERT INTO staff_users (staff_code, full_name, username, password_hash, role, status, permissions_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       RETURNING id, staff_code, full_name, username, role, status, permissions_json, created_at`,
      [staff_code, full_name, username, password_hash, role, status, JSON.stringify(permissions_json)]
    );
    res.status(201).json({ staff: rows[0] });
  } catch (err) {
    console.error("POST /api/staff failed:", err);
    res.status(500).json({ error: "Failed to create staff user" });
  }
});

router.get("/api/staff/me", async (req, res) => {
  try {
    const id = Number(req.staff?.id);
    if (!Number.isFinite(id)) {
      // Signed in with the admin key rather than a staff account.
      res.json({ user: { id: 0, staff_code: "ADMIN-KEY", full_name: "Admin Key", username: "admin-key", role: "Super Admin", status: "Active", permissions_json: {} } });
      return;
    }
    const { rows } = await query(
      `SELECT id, staff_code, full_name, username, role, status, permissions_json FROM staff_users WHERE id = $1`,
      [id]
    );
    if (!rows[0] || rows[0].status !== "Active") {
      res.status(401).json({ error: "Account not available" });
      return;
    }
    res.json({ user: rows[0] });
  } catch (err) {
    console.error("GET /api/staff/me failed:", err);
    res.status(500).json({ error: "Failed to load profile" });
  }
});

router.post("/api/staff/login", async (req, res) => {
  try {
    const { identifier, password } = req.body ?? {};
    if (!identifier || !password) {
      res.status(400).json({ error: "Username/Staff ID and password required" });
      return;
    }
    const { rows } = await query(
      `SELECT * FROM staff_users WHERE username = $1 OR staff_code = $1 LIMIT 1`,
      [identifier]
    );
    const user = rows[0];
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    if (user.status !== "Active") {
      res.status(403).json({ error: "This account is suspended" });
      return;
    }
    res.json({
      token: signStaffToken({ id: user.id, role: user.role, full_name: user.full_name }),
      user: {
        id: user.id,
        staff_code: user.staff_code,
        full_name: user.full_name,
        username: user.username,
        role: user.role,
        status: user.status,
        permissions_json: user.permissions_json,
      },
    });
  } catch (err) {
    console.error("POST /api/staff/login failed:", err);
    res.status(500).json({ error: "Login failed" });
  }
});
