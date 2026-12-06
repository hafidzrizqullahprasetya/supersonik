import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { mediaFolderSchema } from "@civilion/shared";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import { type AuthVariables, createRequireAuth } from "../middleware/auth.js";
import {
  detectMediaSignature,
  getSafeMediaMime,
  resolveSafeMediaFile,
  verifyExistingRegularMediaFile,
} from "../utils/media-security.js";

const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export function createMediaApiRoutes(config: AppConfig) {
  const requireAuth = createRequireAuth(config.jwtSecret);

  return new Hono<{ Variables: AuthVariables }>()
    .post("/upload", requireAuth, async (c) => {
      const body = await c.req.parseBody();
      const uploaded = body.file;
      if (!(uploaded instanceof File)) {
        return c.json({ error: "File tidak ditemukan pada request" }, 400);
      }

      const rawFolder =
        c.req.query("folder") || (typeof body.folder === "string" ? body.folder : "misc");
      const folderResult = mediaFolderSchema.safeParse(rawFolder);
      if (!folderResult.success) {
        return c.json({ error: "Folder tujuan media tidak valid" }, 400);
      }
      const folder = folderResult.data;

      const bytes = new Uint8Array(await uploaded.arrayBuffer());
      if (bytes.byteLength === 0) {
        return c.json({ error: "File kosong tidak dapat diupload" }, 400);
      }

      const detected = detectMediaSignature(bytes);
      if (!detected) {
        return c.json(
          {
            error:
              "Format file tidak didukung. Gunakan MP3, WAV, OGG, M4A, JPG, PNG, WebP, atau AVIF.",
          },
          400,
        );
      }

      if (folder === "audio" && detected.category !== "audio") {
        return c.json({ error: "Folder audio hanya menerima file audio yang valid" }, 400);
      }
      if ((folder === "hero" || folder === "logo") && detected.category !== "image") {
        return c.json({ error: "Folder gambar hanya menerima file gambar yang valid" }, 400);
      }

      const limit = detected.category === "audio" ? MAX_AUDIO_BYTES : MAX_IMAGE_BYTES;
      if (bytes.byteLength > limit) {
        return c.json(
          {
            error: `Ukuran file melebihi batas maksimal (${detected.category === "audio" ? "50MB" : "15MB"})`,
          },
          413,
        );
      }

      const destDir = path.join(config.mediaRoot, folder);
      fs.mkdirSync(destDir, { recursive: true });
      const filename = `${crypto.randomUUID()}${detected.ext}`;
      const destFile = resolveSafeMediaFile(config.mediaRoot, `${folder}/${filename}`);
      if (!destFile) {
        return c.json({ error: "Path file tidak valid" }, 400);
      }

      fs.writeFileSync(destFile, bytes);

      return c.json({
        url: `/media/${folder}/${filename}`,
        filename,
        size: bytes.byteLength,
        mimetype: detected.mime,
      });
    })
    .delete("/*", requireAuth, (c) => {
      const wildcard = c.req.path.replace(/^\/api\/media\/?/, "");
      const target = resolveSafeMediaFile(config.mediaRoot, wildcard);
      if (!target) {
        return c.json({ error: "Path file tidak valid" }, 400);
      }

      const stats = verifyExistingRegularMediaFile(config.mediaRoot, target);
      if (!stats) {
        return c.json({ error: "File tidak ditemukan" }, 404);
      }

      fs.unlinkSync(target);
      return c.json({ message: "File berhasil dihapus", path: wildcard });
    });
}

// Serves uploaded audio/images with HTTP Range (206) support and strict MIME allowlist.
export function createMediaStaticRoutes(config: AppConfig) {
  return new Hono().get("/*", (c) => {
    const wildcard = c.req.path.replace(/^\/media\/?/, "");
    const target = resolveSafeMediaFile(config.mediaRoot, wildcard);
    if (!target) {
      return c.json({ error: "Invalid media path" }, 400);
    }

    const mime = getSafeMediaMime(target);
    if (!mime) {
      return c.json({ error: "Unsupported media type" }, 404);
    }

    const stats = verifyExistingRegularMediaFile(config.mediaRoot, target);
    if (!stats) {
      return c.json({ error: "Media not found" }, 404);
    }

    const totalSize = stats.size;
    const rangeHeader = c.req.header("range");
    const baseHeaders: Record<string, string> = {
      "Content-Type": mime,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=604800",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "cross-origin",
      "Content-Disposition": "inline",
    };

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        return new Response(null, {
          status: 416,
          headers: { ...baseHeaders, "Content-Range": `bytes */${totalSize}` },
        });
      }

      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2] ? Number.parseInt(match[2], 10) : totalSize - 1;
      if (
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        start < 0 ||
        end >= totalSize ||
        start > end
      ) {
        return new Response(null, {
          status: 416,
          headers: { ...baseHeaders, "Content-Range": `bytes */${totalSize}` },
        });
      }

      const chunkSize = end - start + 1;
      const stream = Readable.toWeb(fs.createReadStream(target, { start, end })) as ReadableStream;
      return new Response(stream, {
        status: 206,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Content-Length": String(chunkSize),
        },
      });
    }

    const stream = Readable.toWeb(fs.createReadStream(target)) as ReadableStream;
    return new Response(stream, {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": String(totalSize),
      },
    });
  });
}
