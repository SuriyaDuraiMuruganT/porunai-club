import { Router } from "express";
import { query } from "../db";

/** Finance and GST ledger. */
export const financeRouter = Router();
const router = financeRouter;

// Finance & GST Ledger
router.get("/api/finance", async (_req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM finance_ledger ORDER BY created_at DESC LIMIT 100`);
    res.json({ ledger: rows });
  } catch (err) {
    console.error("GET /api/finance failed:", err);
    res.status(500).json({ error: "Failed to fetch finance ledger" });
  }
});
