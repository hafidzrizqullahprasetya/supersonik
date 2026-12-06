import { siteSettingsSchema } from "@civilion/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import type { ApiStore } from "../db/store.js";
import { type AuthVariables, createRequireAuth } from "../middleware/auth.js";
import { formatZodValidationError } from "./validation.js";

export function createSettingsRoutes(store: ApiStore, config: AppConfig) {
  const requireAuth = createRequireAuth(config.jwtSecret);

  return new Hono<{ Variables: AuthVariables }>()
    .get("/", async (c) => {
      const settings = await store.getSettings();
      return c.json(settings);
    })
    .put(
      "/",
      requireAuth,
      zValidator("json", siteSettingsSchema, formatZodValidationError),
      async (c) => {
        const updates = c.req.valid("json");
        if (Object.keys(updates).length === 0) {
          return c.json({ error: "Tidak ada pengaturan yang diperbarui" }, 400);
        }

        const saved = await store.upsertSettings(updates);
        return c.json({ message: "Pengaturan berhasil disimpan", settings: saved });
      },
    );
}
