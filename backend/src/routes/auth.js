const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { requireAuth, JWT_SECRET } = require("../middlewares/auth");

const router = express.Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const result = await db.query("SELECT * FROM admin_users WHERE LOWER(email) = LOWER($1)", [
      email.trim(),
    ]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: "Email atau password salah" });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: "Email atau password salah" });
    }

    const token = jwt.sign({ userId: user.id, email: user.email, role: "admin" }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      access_token: token,
      token_type: "Bearer",
      expires_in: 7 * 24 * 3600,
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error during login" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  res.json({
    user: req.user,
  });
});

router.post("/change-password", requireAuth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "Password baru minimal 6 karakter" });
    }

    const result = await db.query("SELECT * FROM admin_users WHERE id = $1", [req.user.userId]);
    const user = result.rows[0];
    if (!user) return res.status(404).json({ error: "User tidak ditemukan" });

    const isValid = await bcrypt.compare(oldPassword, user.password_hash);
    if (!isValid) return res.status(401).json({ error: "Password lama salah" });

    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(newPassword, salt);
    await db.query("UPDATE admin_users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [
      newHash,
      user.id,
    ]);

    res.json({ message: "Password berhasil diperbarui" });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
