const express = require("express");
const db = require("../db");
const { requireAuth } = require("../middlewares/auth");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const result = await db.query("SELECT key, value FROM site_settings");
    const settingsMap = {};
    result.rows.forEach((row) => {
      settingsMap[row.key] = row.value;
    });
    res.json(settingsMap);
  } catch (err) {
    console.error("Error fetching settings:", err);
    res.status(500).json({ error: "Failed to load site settings" });
  }
});

router.put("/", requireAuth, async (req, res) => {
  try {
    const updates = req.body;
    if (!updates || typeof updates !== "object") {
      return res.status(400).json({ error: "Invalid settings payload" });
    }

    const saved = {};
    for (const [key, value] of Object.entries(updates)) {
      const result = await db.query(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = NOW()
         RETURNING key, value`,
        [key, JSON.stringify(value)]
      );
      saved[result.rows[0].key] = result.rows[0].value;
    }

    res.json({ message: "Settings saved successfully", settings: saved });
  } catch (err) {
    console.error("Error updating settings:", err);
    res.status(500).json({ error: "Failed to update site settings" });
  }
});

module.exports = router;
