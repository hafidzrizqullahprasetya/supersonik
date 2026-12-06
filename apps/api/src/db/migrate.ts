import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";
import type { Pool } from "pg";
import type { AppConfig } from "../config.js";
import type { Database } from "./index.js";
import { adminUsers, chants, siteSettings } from "./schema.js";

interface BackupSettingItem {
  key: string;
  value?: Record<string, unknown>;
}

interface BackupChantItem {
  id: string;
  sort_order?: number;
  title: string;
  audio_url?: string | null;
  audio_type?: string;
  lyrics?: string[];
  published?: boolean;
  created_at?: string;
  updated_at?: string;
}

function normalizeLegacyUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.includes("/storage/v1/object/public/civilion-media/")) {
    const relative = url.split("/storage/v1/object/public/civilion-media/")[1];
    return relative ? `/media/${relative}` : null;
  }
  return url;
}

function readJsonIfExists<T>(candidates: string[]): T | null {
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
    }
  }
  return null;
}

export async function migrateAndSeed(pool: Pool, db: Database, config: AppConfig): Promise<void> {
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS "pgcrypto";

    CREATE TABLE IF NOT EXISTS admin_users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS chants (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      sort_order INTEGER NOT NULL DEFAULT 0,
      title TEXT NOT NULL,
      audio_url TEXT,
      audio_type TEXT NOT NULL DEFAULT 'audio/mpeg',
      lyrics TEXT[] NOT NULL DEFAULT '{}',
      published BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_chants_sort_order ON chants(sort_order ASC);
    CREATE INDEX IF NOT EXISTS idx_chants_published ON chants(published);
  `);

  const [adminCount] = await db.select({ value: count() }).from(adminUsers);
  if ((adminCount?.value ?? 0) === 0) {
    if (!config.adminPassword || config.adminPassword.length < 8) {
      throw new Error(
        "No admin user exists and ADMIN_PASSWORD (>= 8 chars) is not set for initial seeding",
      );
    }
    const passwordHash = await bcrypt.hash(config.adminPassword, 12);
    await db
      .insert(adminUsers)
      .values({ email: config.adminEmail, passwordHash })
      .onConflictDoNothing();
    console.log(`[Database] Seeded initial admin user: ${config.adminEmail}`);
  }

  const [settingsCount] = await db.select({ value: count() }).from(siteSettings);
  if ((settingsCount?.value ?? 0) === 0) {
    const rawSettings = readJsonIfExists<BackupSettingItem[]>([
      path.join(config.backupDir, "site_settings.json"),
    ]);
    if (rawSettings?.length) {
      for (const item of rawSettings) {
        const value = { ...(item.value ?? {}) };
        if (typeof value.background_url === "string") {
          value.background_url = normalizeLegacyUrl(value.background_url);
        }
        if (typeof value.logo_url === "string") {
          value.logo_url = normalizeLegacyUrl(value.logo_url);
        }
        if (typeof value.collaborator_logo_url === "string") {
          value.collaborator_logo_url = normalizeLegacyUrl(value.collaborator_logo_url);
        }
        await db.insert(siteSettings).values({ key: item.key, value }).onConflictDoNothing();
      }
      console.log(`[Database] Seeded ${rawSettings.length} site settings.`);
    }
  }

  const [chantsCount] = await db.select({ value: count() }).from(chants);
  if ((chantsCount?.value ?? 0) === 0) {
    const rawChants = readJsonIfExists<BackupChantItem[]>([
      path.join(config.backupDir, "chants.json"),
    ]);
    if (rawChants?.length) {
      for (const chant of rawChants) {
        await db
          .insert(chants)
          .values({
            id: chant.id,
            sortOrder: chant.sort_order ?? 0,
            title: chant.title,
            audioUrl: normalizeLegacyUrl(chant.audio_url),
            audioType: chant.audio_type || "audio/mpeg",
            lyrics: chant.lyrics ?? [],
            published: chant.published ?? true,
            createdAt: chant.created_at ? new Date(chant.created_at) : new Date(),
            updatedAt: chant.updated_at ? new Date(chant.updated_at) : new Date(),
          })
          .onConflictDoNothing();
      }
      console.log(`[Database] Seeded ${rawChants.length} chants.`);
    }
  }
}
