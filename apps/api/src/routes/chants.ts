import fs from "node:fs";
import {
  createChantSchema,
  extractMediaPath,
  updateChantSchema,
  uuidSchema,
} from "@civilion/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import type { ApiStore } from "../db/store.js";
import { type AuthVariables, createRequireAuth, isOptionalAdmin } from "../middleware/auth.js";
import { resolveSafeMediaFile, verifyExistingRegularMediaFile } from "../utils/media-security.js";
import { formatZodValidationError } from "./validation.js";

function deleteUnreferencedLocalAudio(mediaRoot: string, audioUrl: string | null) {
  const relative = extractMediaPath(audioUrl);
  if (!relative) return;
  const target = resolveSafeMediaFile(mediaRoot, relative);
  if (!target) return;
  try {
    const stats = verifyExistingRegularMediaFile(mediaRoot, target);
    if (stats) fs.unlinkSync(target);
  } catch (err) {
    console.warn("[Media] Failed cleaning orphan audio:", err);
  }
}

export function createChantsRoutes(store: ApiStore, config: AppConfig) {
  const requireAuth = createRequireAuth(config.jwtSecret);

  return new Hono<{ Variables: AuthVariables }>()
    .get("/", async (c) => {
      const includeDrafts = await isOptionalAdmin(c, config.jwtSecret);
      const rows = await store.listChants(includeDrafts);
      return c.json(rows);
    })
    .post(
      "/",
      requireAuth,
      zValidator("json", createChantSchema, formatZodValidationError),
      async (c) => {
        const body = c.req.valid("json");
        const created = await store.createChant({
          title: body.title,
          sortOrder: body.sort_order,
          audioUrl: body.audio_url ?? null,
          audioType: body.audio_type,
          lyrics: body.lyrics,
          published: body.published,
        });
        return c.json(created, 201);
      },
    )
    .put(
      "/:id",
      requireAuth,
      zValidator("json", updateChantSchema, formatZodValidationError),
      async (c) => {
        const idCheck = uuidSchema.safeParse(c.req.param("id"));
        if (!idCheck.success) {
          return c.json({ error: "ID chant tidak valid" }, 400);
        }

        const body = c.req.valid("json");
        const updated = await store.updateChant(idCheck.data, {
          title: body.title,
          sortOrder: body.sort_order,
          audioUrl: body.audio_url,
          audioType: body.audio_type,
          lyrics: body.lyrics,
          published: body.published,
        });

        if (!updated) {
          return c.json({ error: "Chant tidak ditemukan" }, 404);
        }

        return c.json(updated);
      },
    )
    .delete("/:id", requireAuth, async (c) => {
      const idCheck = uuidSchema.safeParse(c.req.param("id"));
      if (!idCheck.success) {
        return c.json({ error: "ID chant tidak valid" }, 400);
      }

      const deleted = await store.deleteChant(idCheck.data);
      if (!deleted) {
        return c.json({ error: "Chant tidak ditemukan" }, 404);
      }

      if (deleted.audio_url) {
        const refs = await store.countOtherChantsUsingAudio(deleted.id, deleted.audio_url);
        if (refs === 0) {
          deleteUnreferencedLocalAudio(config.mediaRoot, deleted.audio_url);
        }
      }

      return c.json({ message: "Chant berhasil dihapus", id: deleted.id });
    });
}
