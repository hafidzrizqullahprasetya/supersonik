import { describe, expect, it } from "vitest";
import {
  createChantSchema,
  extractMediaPath,
  formatAudioTime,
  isSafeUrlOrAssetPath,
  resolveMediaUrl,
  siteSettingsSchema,
  updateChantSchema,
} from "../index.js";

describe("shared schemas", () => {
  it("preserves omitted fields on partial chant update", () => {
    const parsed = updateChantSchema.parse({ title: "Teknik Jaya" });
    expect(parsed.title).toBe("Teknik Jaya");
    expect(parsed.lyrics).toBeUndefined();
    expect(parsed.audio_url).toBeUndefined();
  });

  it("clears audio_url only when explicitly empty or null", () => {
    expect(updateChantSchema.parse({ audio_url: "" }).audio_url).toBeNull();
    expect(updateChantSchema.parse({ audio_url: null }).audio_url).toBeNull();
  });

  it("rejects unknown settings keys", () => {
    const result = siteSettingsSchema.safeParse({
      hero: { title: "CIVILION" },
      injected_key: { evil: true },
    });
    expect(result.success).toBe(false);
  });

  it("rejects CSS injection and javascript URLs", () => {
    expect(isSafeUrlOrAssetPath('https://evil.com/x") ; background: red')).toBe(false);
    expect(isSafeUrlOrAssetPath("javascript:alert(1)")).toBe(false);
    expect(isSafeUrlOrAssetPath("/media/hero/../etc/passwd")).toBe(false);
    expect(isSafeUrlOrAssetPath("/media/hero/valid-file.jpg")).toBe(true);
    expect(isSafeUrlOrAssetPath("logo-civilion.jpg")).toBe(true);
  });

  it("parses multiline lyrics cleanly on create", () => {
    const chant = createChantSchema.parse({
      title: "  Mars Sipil  ",
      lyrics: "Baris satu\n\n  Baris dua  \n",
    });
    expect(chant.title).toBe("Mars Sipil");
    expect(chant.lyrics).toEqual(["Baris satu", "Baris dua"]);
    expect(chant.published).toBe(true);
  });
});

describe("media helpers", () => {
  it("resolves /media, legacy bare assets, and external URLs safely", () => {
    const api = "https://civilion-api.hafidz.ai.id/";
    expect(resolveMediaUrl("/media/audio/a.mp3", api)).toBe(
      "https://civilion-api.hafidz.ai.id/media/audio/a.mp3",
    );
    expect(resolveMediaUrl("logo-civilion.jpg", api)).toBe("/assets/images/logo-civilion.jpg");
    expect(resolveMediaUrl("public/assets/images/hero-bg.webp", api)).toBe(
      "/assets/images/hero-bg.webp",
    );
    expect(resolveMediaUrl("javascript:alert(1)", api)).toBe("");
  });

  it("extracts media path cleanly and rejects traversal", () => {
    expect(extractMediaPath("/media/audio/track.mp3")).toBe("audio/track.mp3");
    expect(extractMediaPath("https://civilion-api.hafidz.ai.id/media/hero/x.jpg")).toBe(
      "hero/x.jpg",
    );
    expect(extractMediaPath("/media/../secret")).toBeNull();
  });

  it("formats audio durations", () => {
    expect(formatAudioTime(0)).toBe("0:00");
    expect(formatAudioTime(65.8)).toBe("1:05");
    expect(formatAudioTime(Number.NaN)).toBe("0:00");
  });
});
