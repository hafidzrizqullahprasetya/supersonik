/**
 * Centralized application configuration.
 * Validates required env vars and provides typed defaults.
 * @module config
 */
require("dotenv").config();

function required(name, fallback) {
  const value = process.env[name] || fallback;
  if (value === undefined || value === null || value === "") {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

const config = {
  port: parseInt(process.env.PORT || "1949", 10),
  env: process.env.NODE_ENV || "development",
  databaseUrl: required(
    "DATABASE_URL",
    "postgresql://civilion_user:civilion_secure_pass@localhost:5432/civilion_db"
  ),
  jwtSecret: required("JWT_SECRET", "super_secret_jwt_key_civilion_1949"),
  adminEmail: (process.env.ADMIN_EMAIL || "admin@gmail.com").toLowerCase().trim(),
  adminPassword: process.env.ADMIN_PASSWORD || "admin12345",
  corsOrigin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
    : "*",
  mediaRoot: require("path").join(__dirname, "..", "..", "data", "media"),
};

if (config.jwtSecret === "super_secret_jwt_key_civilion_1949" && config.env === "production") {
  console.warn("[Config] WARNING: Using default JWT_SECRET in production. Set JWT_SECRET env var.");
}

module.exports = config;
