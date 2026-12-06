import { isSafeUrlOrAssetPath } from "./schemas.js";

const LEGACY_BARE_ASSET = /^[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp|avif)$/i;

export function resolveMediaUrl(rawUrl: string | null | undefined, apiBaseUrl: string): string {
  if (!rawUrl) return "";
  const trimmed = rawUrl.trim();
  if (!trimmed || !isSafeUrlOrAssetPath(trimmed)) return "";

  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }

  if (trimmed.startsWith("/media/")) {
    const cleanBase = apiBaseUrl.replace(/\/+$/, "");
    return `${cleanBase}${trimmed}`;
  }

  if (trimmed.startsWith("/assets/")) {
    return trimmed;
  }

  if (trimmed.startsWith("public/assets/")) {
    return `/${trimmed.slice("public/".length)}`;
  }

  if (trimmed.startsWith("/public/assets/")) {
    return trimmed.slice("/public".length);
  }

  if (LEGACY_BARE_ASSET.test(trimmed)) {
    return `/assets/images/${trimmed}`;
  }

  return "";
}

export function extractMediaPath(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const marker = "/media/";
  const idx = rawUrl.indexOf(marker);
  if (idx === -1) return null;
  const extracted = rawUrl.slice(idx + marker.length).replace(/^\/+/, "");
  if (!extracted || extracted.includes("..")) return null;
  return extracted;
}

export function normalizeBrandText(text: string): string {
  return text.replace(/supersonik/gi, "CIVILION");
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
