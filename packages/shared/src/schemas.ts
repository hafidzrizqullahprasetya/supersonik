import { z } from "zod";

const UNSAFE_URL_CHARS = /["'()<>\s]/;
const SAFE_RELATIVE_ASSET = /^\/?(?:media|assets|public\/assets)\/[a-zA-Z0-9._/-]+$/;
const SAFE_LEGACY_FILENAME = /^[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp|avif|mp3|wav|ogg|m4a)$/i;

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

export function isSafeUrlOrAssetPath(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (UNSAFE_URL_CHARS.test(trimmed) || hasControlChar(trimmed)) return false;
  if (trimmed.includes("..")) return false;

  if (SAFE_RELATIVE_ASSET.test(trimmed) || SAFE_LEGACY_FILENAME.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const safeAssetUrlSchema = z.string().trim().max(2048).refine(isSafeUrlOrAssetPath, {
  message: "URL media harus menggunakan https/http atau path /media yang valid",
});

export const safeExternalUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => {
      if (!value) return true;
      if (UNSAFE_URL_CHARS.test(value)) return false;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "URL eksternal harus menggunakan https atau http" },
  );

export const uuidSchema = z.uuid("ID tidak valid");

export const audioTypeSchema = z.enum([
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/mp4",
  "audio/webm",
]);

export const mediaFolderSchema = z.enum(["audio", "hero", "logo", "misc"]);

export const lyricsInputSchema = z.union([z.array(z.string()), z.string()]).transform((value) => {
  const lines = Array.isArray(value) ? value : value.split("\n");
  return lines.map((line) => line.trim()).filter(Boolean);
});

export const chantSchema = z.object({
  id: uuidSchema,
  sort_order: z.number().int().min(0),
  title: z.string().min(1),
  audio_url: z.string().nullable(),
  audio_type: z.string(),
  lyrics: z.array(z.string()),
  published: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const createChantSchema = z.object({
  title: z.string().trim().min(1, "Judul chant wajib diisi").max(200),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  audio_url: safeAssetUrlSchema
    .nullable()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  audio_type: audioTypeSchema.default("audio/mpeg"),
  lyrics: lyricsInputSchema.default([]),
  published: z.boolean().default(true),
});

export const updateChantSchema = z
  .object({
    title: z.string().trim().min(1, "Judul chant tidak boleh kosong").max(200).optional(),
    sort_order: z.coerce.number().int().min(0).max(9999).optional(),
    audio_url: safeAssetUrlSchema
      .nullable()
      .optional()
      .transform((value) => {
        if (value === undefined) return undefined;
        return value && value.length > 0 ? value : null;
      }),
    audio_type: audioTypeSchema.optional(),
    lyrics: lyricsInputSchema.optional(),
    published: z.boolean().optional(),
  })
  .strict();

export const heroSettingsSchema = z
  .object({
    eyebrow: z.string().trim().max(120).optional(),
    title: z.string().trim().max(80).optional(),
    title_emphasis: z.string().trim().max(80).optional(),
    description: z.string().trim().max(500).optional(),
    location: z.string().trim().max(160).optional(),
    background_url: safeAssetUrlSchema.optional(),
  })
  .strict();

export const releaseSettingsSchema = z
  .object({
    eyebrow: z.string().trim().max(120).optional(),
    title: z.string().trim().max(80).optional(),
    title_emphasis: z.string().trim().max(80).optional(),
    cover_label: z.string().trim().max(80).optional(),
    cover_title: z.string().trim().max(80).optional(),
  })
  .strict();

export const brandingSettingsSchema = z
  .object({
    logo_url: safeAssetUrlSchema.optional(),
    collaborator_logo_url: safeAssetUrlSchema.optional(),
    source_url: safeExternalUrlSchema.optional(),
  })
  .strict();

export const footerSettingsSchema = z
  .object({
    text: z.string().trim().max(240).optional(),
  })
  .strict();

export const siteSettingsSchema = z
  .object({
    hero: heroSettingsSchema.optional(),
    release: releaseSettingsSchema.optional(),
    branding: brandingSettingsSchema.optional(),
    footer: footerSettingsSchema.optional(),
  })
  .strict();

export const loginSchema = z.object({
  email: z.email("Format email tidak valid").transform((value) => value.toLowerCase().trim()),
  password: z.string().min(1, "Password wajib diisi").max(128),
});

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, "Password lama wajib diisi").max(128),
  newPassword: z.string().min(8, "Password baru minimal 8 karakter").max(128),
});

export const authUserSchema = z.object({
  id: uuidSchema,
  email: z.email(),
});

export const loginResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.literal("Bearer"),
  expires_in: z.number().int().positive(),
  user: authUserSchema,
});

export const mediaUploadResponseSchema = z.object({
  url: z.string(),
  filename: z.string(),
  size: z.number().int().nonnegative(),
  mimetype: z.string(),
});

export type AudioType = z.infer<typeof audioTypeSchema>;
export type MediaFolder = z.infer<typeof mediaFolderSchema>;
export type Chant = z.infer<typeof chantSchema>;
export type CreateChantInput = z.input<typeof createChantSchema>;
export type UpdateChantInput = z.input<typeof updateChantSchema>;
export type HeroSettings = z.infer<typeof heroSettingsSchema>;
export type ReleaseSettings = z.infer<typeof releaseSettingsSchema>;
export type BrandingSettings = z.infer<typeof brandingSettingsSchema>;
export type FooterSettings = z.infer<typeof footerSettingsSchema>;
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export type LoginInput = z.input<typeof loginSchema>;
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type MediaUploadResponse = z.infer<typeof mediaUploadResponseSchema>;
