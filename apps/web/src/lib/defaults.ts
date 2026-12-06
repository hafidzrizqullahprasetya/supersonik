import type { SiteSettings } from "@civilion/shared";

export const PUBLIC_API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://civilion-api.hafidz.ai.id"
).replace(/\/+$/, "");

export function getServerApiUrl(): string {
  return (process.env.API_INTERNAL_URL || PUBLIC_API_URL).replace(/\/+$/, "");
}

export const DEFAULT_SITE_SETTINGS: Required<{
  hero: Required<NonNullable<SiteSettings["hero"]>>;
  release: Required<NonNullable<SiteSettings["release"]>>;
  branding: Required<NonNullable<SiteSettings["branding"]>>;
  footer: Required<NonNullable<SiteSettings["footer"]>>;
}> = {
  hero: {
    eyebrow: "Official Supporter · Teknik Sipil & Lingkungan UGM",
    title: "CIVILION",
    title_emphasis: "1949",
    description:
      "Official supporter komunitas Teknik Sipil dan Lingkungan UGM. ¡Vinci per noi! Pilih chant, tekan play, dan nyalakan tribun.",
    location: "Departemen Teknik Sipil dan Lingkungan UGM, Yogyakarta",
    background_url: "/assets/images/hero-bg.webp",
  },
  release: {
    eyebrow: "Koleksi chant CIVILION",
    title: "THIS IS US!",
    title_emphasis: "",
    cover_label: "CIVILION 1949",
    cover_title: "CIVILION CHANT!",
  },
  branding: {
    logo_url: "/assets/images/logo-civilion.jpg",
    collaborator_logo_url: "/assets/images/logo-civilion.jpg",
    source_url: "https://www.instagram.com/civilion1949/",
  },
  footer: {
    text: "CIVILION 1949. Teknik Sipil dan Lingkungan UGM.",
  },
};

export function mergeWithDefaultSettings(raw: SiteSettings | null | undefined) {
  return {
    hero: { ...DEFAULT_SITE_SETTINGS.hero, ...(raw?.hero ?? {}) },
    release: { ...DEFAULT_SITE_SETTINGS.release, ...(raw?.release ?? {}) },
    branding: { ...DEFAULT_SITE_SETTINGS.branding, ...(raw?.branding ?? {}) },
    footer: { ...DEFAULT_SITE_SETTINGS.footer, ...(raw?.footer ?? {}) },
  };
}
