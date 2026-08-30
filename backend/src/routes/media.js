const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const config = require("../config");
const { requireAuth } = require("../middlewares/auth");
const { sanitizeFolder } = require("../utils/helpers");

const router = express.Router();
const mediaRoot = config.mediaRoot;

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = sanitizeFolder(req.query.folder || req.body.folder || "misc");
    const dest = path.join(mediaRoot, folder);
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".bin";
    const uuid = crypto.randomUUID();
    cb(null, `${uuid}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.post("/upload", requireAuth, upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const folder = sanitizeFolder(req.query.folder || req.body.folder || "misc");
    const relativeUrl = `/media/${folder}/${req.file.filename}`;
    res.json({
      url: relativeUrl,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: "File upload failed" });
  }
});

router.delete("/*", requireAuth, (req, res) => {
  try {
    const relativePath = (req.params[0] || "").replace(/^\/+/, "");
    if (!relativePath || relativePath.includes("..")) {
      return res.status(400).json({ error: "Invalid file path" });
    }
    const targetFile = path.join(mediaRoot, relativePath);
    if (fs.existsSync(targetFile)) {
      fs.unlinkSync(targetFile);
      return res.json({ message: "File deleted successfully", path: relativePath });
    }
    res.status(404).json({ error: "File not found" });
  } catch (err) {
    console.error("Delete file error:", err);
    res.status(500).json({ error: "Failed to delete file" });
  }
});

module.exports = router;
