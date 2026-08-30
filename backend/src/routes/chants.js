const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { requireAuth, JWT_SECRET } = require("../middlewares/auth");
const { parseLyrics, validateChantPayload } = require("../utils/validators");

const router = express.Router();

function checkAdminOptional(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded && decoded.role === "admin";
  } catch {
    return false;
  }
}

router.get("/", async (req, res) => {
  try {
    const isAdmin = checkAdminOptional(req);
    let query = "SELECT * FROM chants ORDER BY sort_order ASC, created_at ASC";
    if (!isAdmin) {
      query = "SELECT * FROM chants WHERE published = true ORDER BY sort_order ASC, created_at ASC";
    }
    const result = await db.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching chants:", err);
    res.status(500).json({ error: "Failed to fetch chants" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const { title, sort_order, audio_url, audio_type, lyrics, published } = req.body;
    const errors = validateChantPayload(req.body);
    if (errors.length) {
      return res.status(400).json({ error: errors.join(", ") });
    }

    const lyricsArray = parseLyrics(lyrics);

    const result = await db.query(
      `INSERT INTO chants (title, sort_order, audio_url, audio_type, lyrics, published)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        title.trim(),
        Number.isInteger(Number(sort_order)) ? Number(sort_order) : 0,
        audio_url || null,
        audio_type || "audio/mpeg",
        lyricsArray,
        published !== false,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Error creating chant:", err);
    res.status(500).json({ error: "Failed to create chant" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, sort_order, audio_url, audio_type, lyrics, published } = req.body;

    const lyricsArray = parseLyrics(lyrics);

    const result = await db.query(
      `UPDATE chants
       SET title = COALESCE($1, title),
           sort_order = COALESCE($2, sort_order),
           audio_url = $3,
           audio_type = COALESCE($4, audio_type),
           lyrics = COALESCE($5, lyrics),
           published = COALESCE($6, published),
           updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [
        title ? title.trim() : null,
        sort_order !== undefined ? Number(sort_order) : null,
        audio_url !== undefined ? audio_url : null,
        audio_type || null,
        lyricsArray,
        published !== undefined ? Boolean(published) : null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Chant not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error updating chant:", err);
    res.status(500).json({ error: "Failed to update chant" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query("DELETE FROM chants WHERE id = $1 RETURNING id", [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Chant not found" });
    }
    res.json({ message: "Chant deleted successfully", id });
  } catch (err) {
    console.error("Error deleting chant:", err);
    res.status(500).json({ error: "Failed to delete chant" });
  }
});

module.exports = router;
