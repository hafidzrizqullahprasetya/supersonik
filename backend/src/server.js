const express = require("express");
const cors = require("cors");
const config = require("./config");
const { migrateAndSeed } = require("./db/migrate");
const { errorHandler, notFoundHandler } = require("./middlewares/errorHandler");

const authRoutes = require("./routes/auth");
const settingsRoutes = require("./routes/settings");
const chantsRoutes = require("./routes/chants");
const mediaRoutes = require("./routes/media");

const app = express();
const PORT = config.port;

const corsOrigins = config.corsOrigin;
app.use(
  cors({
    origin: corsOrigins === "*" ? true : corsOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

const mediaPath = config.mediaRoot;
app.use(
  "/media",
  express.static(mediaPath, {
    maxAge: "7d",
    acceptRanges: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".mp3") || filePath.endsWith(".wav")) {
        res.setHeader("Cache-Control", "public, max-age=604800");
      }
    },
  })
);

app.use("/api/auth", authRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/chants", chantsRoutes);
app.use("/api/media", mediaRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "civilion-backend",
    version: "1.0.0",
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await migrateAndSeed();
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Civilion Backend running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

start();
