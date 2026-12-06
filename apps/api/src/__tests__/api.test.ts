import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Chant, SiteSettings } from "@civilion/shared";
import bcrypt from "bcryptjs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import type { AppConfig } from "../config.js";
import type { AdminUserRow } from "../db/schema.js";
import type { ApiStore } from "../db/store.js";

function createMemoryStore(admin: AdminUserRow): ApiStore {
  const chantsMap = new Map<string, Chant>();
  let settings: SiteSettings = {
    hero: { title: "CIVILION", title_emphasis: "1949" },
  };
  let adminRow = { ...admin };

  return {
    async findAdminByEmail(email) {
      return adminRow.email.toLowerCase() === email.toLowerCase() ? adminRow : null;
    },
    async findAdminById(id) {
      return adminRow.id === id ? adminRow : null;
    },
    async updateAdminPassword(_id, passwordHash) {
      adminRow = { ...adminRow, passwordHash, updatedAt: new Date() };
    },
    async listChants(includeDrafts) {
      const list = [...chantsMap.values()].filter((c) => includeDrafts || c.published);
      return list.sort((a, b) => a.sort_order - b.sort_order);
    },
    async createChant(data) {
      const now = new Date().toISOString();
      const created: Chant = {
        id: crypto.randomUUID(),
        sort_order: data.sortOrder,
        title: data.title,
        audio_url: data.audioUrl,
        audio_type: data.audioType,
        lyrics: data.lyrics,
        published: data.published,
        created_at: now,
        updated_at: now,
      };
      chantsMap.set(created.id, created);
      return created;
    },
    async updateChant(id, data) {
      const existing = chantsMap.get(id);
      if (!existing) return null;
      const next: Chant = {
        ...existing,
        title: data.title !== undefined ? data.title : existing.title,
        sort_order: data.sortOrder !== undefined ? data.sortOrder : existing.sort_order,
        audio_url: data.audioUrl !== undefined ? data.audioUrl : existing.audio_url,
        audio_type: data.audioType !== undefined ? data.audioType : existing.audio_type,
        lyrics: data.lyrics !== undefined ? data.lyrics : existing.lyrics,
        published: data.published !== undefined ? data.published : existing.published,
        updated_at: new Date().toISOString(),
      };
      chantsMap.set(id, next);
      return next;
    },
    async deleteChant(id) {
      const existing = chantsMap.get(id) ?? null;
      chantsMap.delete(id);
      return existing;
    },
    async countOtherChantsUsingAudio(excludeId, audioUrl) {
      let total = 0;
      for (const chant of chantsMap.values()) {
        if (chant.id !== excludeId && chant.audio_url === audioUrl) total++;
      }
      return total;
    },
    async getSettings() {
      return settings;
    },
    async upsertSettings(updates) {
      settings = { ...settings, ...updates };
      return updates;
    },
  };
}

describe("Civilion Hono API", () => {
  let mediaRoot: string;
  let config: AppConfig;
  let store: ApiStore;
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    mediaRoot = fs.mkdtempSync(path.join(os.tmpdir(), "civilion-api-test-"));
    config = {
      port: 1949,
      env: "test",
      databaseUrl: "postgresql://test",
      jwtSecret: "test_secret_key_that_is_at_least_32_characters_long",
      adminEmail: "admin@civilion.id",
      adminPassword: "strongpassword123",
      corsOrigins: ["https://chant-civilion.vercel.app"],
      mediaRoot,
      backupDir: mediaRoot,
    };

    const passwordHash = await bcrypt.hash("strongpassword123", 4);
    store = createMemoryStore({
      id: crypto.randomUUID(),
      email: "admin@civilion.id",
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    app = createApp(store, config);
  });

  afterEach(() => {
    fs.rmSync(mediaRoot, { recursive: true, force: true });
  });

  async function loginAsAdmin(): Promise<string> {
    const res = await app.request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@civilion.id", password: "strongpassword123" }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { access_token: string };
    return data.access_token;
  }

  it("enforces CORS allowlist instead of wildcard", async () => {
    const allowed = await app.request("/api/health", {
      headers: { Origin: "https://chant-civilion.vercel.app" },
    });
    expect(allowed.headers.get("access-control-allow-origin")).toBe(
      "https://chant-civilion.vercel.app",
    );

    const blocked = await app.request("/api/health", {
      headers: { Origin: "https://evil.example" },
    });
    expect(blocked.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("rate limits repeated login attempts", async () => {
    for (let i = 0; i < 5; i++) {
      const res = await app.request("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.1" },
        body: JSON.stringify({ email: "admin@civilion.id", password: "wrong" }),
      });
      expect(res.status).toBe(401);
    }

    const limited = await app.request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.1" },
      body: JSON.stringify({ email: "admin@civilion.id", password: "wrong" }),
    });
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBeTruthy();
  });

  it("preserves lyrics and audio_url on partial PUT and validates UUID", async () => {
    const token = await loginAsAdmin();

    const createRes = await app.request("/api/chants", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: "Teknik Jaya",
        sort_order: 1,
        audio_url: "/media/audio/test.mp3",
        lyrics: ["Satu", "Dua"],
        published: true,
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as Chant;

    const badUuidRes = await app.request("/api/chants/not-a-uuid", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: "Updated" }),
    });
    expect(badUuidRes.status).toBe(400);

    const updateRes = await app.request(`/api/chants/${created.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: "Teknik Jaya Baru" }),
    });
    expect(updateRes.status).toBe(200);
    const updated = (await updateRes.json()) as Chant;
    expect(updated.title).toBe("Teknik Jaya Baru");
    expect(updated.lyrics).toEqual(["Satu", "Dua"]);
    expect(updated.audio_url).toBe("/media/audio/test.mp3");
  });

  it("rejects unknown settings keys and unsafe CSS URLs", async () => {
    const token = await loginAsAdmin();

    const unknownKey = await app.request("/api/settings", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ arbitrary: { foo: "bar" } }),
    });
    expect(unknownKey.status).toBe(400);

    const cssInjection = await app.request("/api/settings", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ hero: { background_url: 'https://x.com/a");alert(1)' } }),
    });
    expect(cssInjection.status).toBe(400);
  });

  it("blocks HTML upload and serves verified MP3 with Range support", async () => {
    const token = await loginAsAdmin();

    const badForm = new FormData();
    badForm.append(
      "file",
      new File(["<script>alert(1)</script>"], "evil.html", { type: "text/html" }),
    );
    const blocked = await app.request("/api/media/upload?folder=hero", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: badForm,
    });
    expect(blocked.status).toBe(400);

    const mp3Bytes = new Uint8Array(64);
    mp3Bytes.set([0x49, 0x44, 0x33, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);
    const okForm = new FormData();
    okForm.append("file", new File([mp3Bytes], "track.mp3", { type: "audio/mpeg" }));

    const uploaded = await app.request("/api/media/upload?folder=audio", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: okForm,
    });
    expect(uploaded.status).toBe(200);
    const meta = (await uploaded.json()) as { url: string };
    expect(meta.url).toMatch(/^\/media\/audio\/.+\.mp3$/);

    const rangeRes = await app.request(meta.url, {
      headers: { Range: "bytes=0-15" },
    });
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get("content-type")).toBe("audio/mpeg");
    expect(rangeRes.headers.get("content-range")).toBe("bytes 0-15/64");
    expect(rangeRes.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
