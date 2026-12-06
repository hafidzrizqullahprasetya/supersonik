import path from "node:path";
import "dotenv/config";

export interface AppConfig {
  port: number;
  env: "development" | "test" | "production";
  databaseUrl: string;
  jwtSecret: string;
  adminEmail: string;
  adminPassword: string;
  corsOrigins: string[];
  mediaRoot: string;
  backupDir: string;
}

const DEFAULT_CORS_ORIGINS = ["https://chant-civilion.vercel.app", "http://localhost:3000"];

function parseEnvMode(raw: string | undefined): AppConfig["env"] {
  if (raw === "production" || raw === "test") return raw;
  return "development";
}

function parseCorsOrigins(raw: string | undefined): string[] {
  if (!raw?.trim()) return DEFAULT_CORS_ORIGINS;
  const parsed = raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== "*");
  return parsed.length > 0 ? parsed : DEFAULT_CORS_ORIGINS;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const mode = parseEnvMode(env.NODE_ENV);
  const isProd = mode === "production";

  const databaseUrl =
    env.DATABASE_URL ||
    (isProd ? "" : "postgresql://civilion_user:local_dev_only@localhost:5432/civilion_db");
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required in production");
  }

  const jwtSecret =
    env.JWT_SECRET || (isProd ? "" : "dev_only_jwt_secret_must_be_at_least_32_chars");
  if (isProd && jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters in production");
  }

  const port = Number.parseInt(env.PORT || "1949", 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${env.PORT}`);
  }

  return {
    port,
    env: mode,
    databaseUrl,
    jwtSecret,
    adminEmail: (env.ADMIN_EMAIL || "admin@gmail.com").toLowerCase().trim(),
    adminPassword: env.ADMIN_PASSWORD || "",
    corsOrigins: parseCorsOrigins(env.CORS_ORIGIN),
    mediaRoot: env.MEDIA_ROOT
      ? path.resolve(env.MEDIA_ROOT)
      : path.resolve(process.cwd(), "data/media"),
    backupDir: env.BACKUP_DIR ? path.resolve(env.BACKUP_DIR) : "/backup_supabase",
  };
}
