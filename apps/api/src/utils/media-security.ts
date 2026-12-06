import fs from "node:fs";
import path from "node:path";

export type MediaCategory = "audio" | "image";

export interface DetectedMedia {
  category: MediaCategory;
  ext: string;
  mime: string;
}

const EXTENSION_MIME_MAP: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".webm": "audio/webm",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

function matchesBytes(buf: Uint8Array, offset: number, signature: number[]): boolean {
  if (buf.length < offset + signature.length) return false;
  return signature.every((byte, idx) => buf[offset + idx] === byte);
}

function matchesAscii(buf: Uint8Array, offset: number, text: string): boolean {
  if (buf.length < offset + text.length) return false;
  for (let i = 0; i < text.length; i++) {
    if (buf[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

// Inspects magic bytes instead of trusting client MIME headers or filenames.
export function detectMediaSignature(buf: Uint8Array): DetectedMedia | null {
  if (buf.length < 12) return null;

  // PNG
  if (matchesBytes(buf, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { category: "image", ext: ".png", mime: "image/png" };
  }

  // JPEG
  if (matchesBytes(buf, 0, [0xff, 0xd8, 0xff])) {
    return { category: "image", ext: ".jpg", mime: "image/jpeg" };
  }

  // RIFF container: WEBP or WAV
  if (matchesAscii(buf, 0, "RIFF")) {
    if (matchesAscii(buf, 8, "WEBP")) {
      return { category: "image", ext: ".webp", mime: "image/webp" };
    }
    if (matchesAscii(buf, 8, "WAVE")) {
      return { category: "audio", ext: ".wav", mime: "audio/wav" };
    }
  }

  // ISO BMFF (ftyp): AVIF vs M4A/MP4 audio
  if (matchesAscii(buf, 4, "ftyp")) {
    const brand = String.fromCharCode(buf[8] ?? 0, buf[9] ?? 0, buf[10] ?? 0, buf[11] ?? 0);
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return { category: "image", ext: ".avif", mime: "image/avif" };
    }
    if (brand === "M4A " || brand === "isom" || brand === "mp42" || brand === "iso2") {
      return { category: "audio", ext: ".m4a", mime: "audio/mp4" };
    }
  }

  // OGG
  if (matchesAscii(buf, 0, "OggS")) {
    return { category: "audio", ext: ".ogg", mime: "audio/ogg" };
  }

  // WebM / EBML
  if (matchesBytes(buf, 0, [0x1a, 0x45, 0xdf, 0xa3])) {
    return { category: "audio", ext: ".webm", mime: "audio/webm" };
  }

  // MP3 with ID3 tag or raw MPEG frame sync
  if (matchesAscii(buf, 0, "ID3")) {
    return { category: "audio", ext: ".mp3", mime: "audio/mpeg" };
  }
  const b0 = buf[0] ?? 0;
  const b1 = buf[1] ?? 0;
  if (b0 === 0xff && (b1 & 0xe0) === 0xe0 && (b1 & 0x06) !== 0) {
    return { category: "audio", ext: ".mp3", mime: "audio/mpeg" };
  }

  return null;
}

export function getSafeMediaMime(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase();
  return EXTENSION_MIME_MAP[ext] ?? null;
}

export function resolveSafeMediaFile(mediaRoot: string, rawRelativePath: string): string | null {
  const normalizedInput = rawRelativePath.replace(/^\/+/, "");
  if (
    !normalizedInput ||
    normalizedInput.includes("\0") ||
    normalizedInput.includes("\\") ||
    normalizedInput.includes("..")
  ) {
    return null;
  }

  const rootResolved = path.resolve(mediaRoot);
  const candidate = path.resolve(rootResolved, normalizedInput);
  const rootPrefix = rootResolved.endsWith(path.sep) ? rootResolved : `${rootResolved}${path.sep}`;

  if (!candidate.startsWith(rootPrefix)) {
    return null;
  }

  return candidate;
}

export function verifyExistingRegularMediaFile(
  mediaRoot: string,
  candidatePath: string,
): fs.Stats | null {
  if (!fs.existsSync(candidatePath)) return null;

  const realRoot = fs.realpathSync(mediaRoot);
  const realTarget = fs.realpathSync(candidatePath);
  const realRootPrefix = realRoot.endsWith(path.sep) ? realRoot : `${realRoot}${path.sep}`;

  if (!realTarget.startsWith(realRootPrefix)) {
    return null;
  }

  const stats = fs.lstatSync(realTarget);
  if (!stats.isFile()) return null;

  return stats;
}
