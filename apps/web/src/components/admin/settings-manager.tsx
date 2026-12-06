"use client";

import { extractMediaPath, resolveMediaUrl, type SiteSettings } from "@civilion/shared";
import { useEffect, useMemo, useState } from "react";
import { deleteAdminMedia, saveAdminSettings, uploadAdminMedia } from "@/lib/api";
import { mergeWithDefaultSettings, PUBLIC_API_URL } from "@/lib/defaults";
import type { ModalConfig } from "./confirm-modal";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

interface SettingsManagerProps {
  token: string;
  initialSettings: SiteSettings;
  onUpdated: (next: SiteSettings) => void;
  onError: (err: unknown) => void;
  openModal: (config: ModalConfig) => Promise<boolean>;
}

export function SettingsManager({
  token,
  initialSettings,
  onUpdated,
  onError,
  openModal,
}: SettingsManagerProps) {
  const baseline = useMemo(() => mergeWithDefaultSettings(initialSettings), [initialSettings]);
  const [form, setForm] = useState(baseline);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  useEffect(() => {
    setForm(baseline);
  }, [baseline]);

  const hasUnsavedChanges = JSON.stringify(form) !== JSON.stringify(baseline);

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await saveAdminSettings(token, form);
      onUpdated(form);
      await openModal({
        title: "Pengaturan tersimpan",
        message: "Perubahan teks dan media halaman publik telah disimpan.",
      });
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (
    file: File,
    group: "hero" | "branding",
    field: "background_url" | "logo_url" | "collaborator_logo_url",
  ) => {
    if (file.size > MAX_IMAGE_BYTES) {
      await openModal({
        title: "Gambar terlalu besar",
        message: "Ukuran maksimal gambar adalah 15 MB.",
        tone: "danger",
      });
      return;
    }

    const key = `${group}.${field}`;
    setUploadingField(key);
    try {
      const folder = group === "hero" ? "hero" : "logo";
      const uploaded = await uploadAdminMedia(token, file, folder);
      const nextForm = {
        ...form,
        [group]: {
          ...form[group],
          [field]: uploaded.url,
        },
      };
      setForm(nextForm);
      await saveAdminSettings(token, { [group]: nextForm[group] });
      onUpdated(nextForm);
      await openModal({
        title: "Gambar diperbarui",
        message: "Media baru sudah diupload dan langsung dipakai halaman publik.",
      });
    } catch (err) {
      onError(err);
    } finally {
      setUploadingField(null);
    }
  };

  const handleDeleteImage = async (
    group: "hero" | "branding",
    field: "background_url" | "logo_url" | "collaborator_logo_url",
  ) => {
    const currentUrl =
      group === "hero"
        ? form.hero.background_url
        : field === "logo_url"
          ? form.branding.logo_url
          : form.branding.collaborator_logo_url;

    if (!currentUrl) return;
    const ok = await openModal({
      title: "Reset gambar?",
      message: "Gambar kustom akan dihapus dari server dan halaman kembali ke aset bawaan.",
      tone: "danger",
      confirm: true,
      confirmLabel: "Reset",
    });
    if (!ok) return;

    try {
      const relPath = extractMediaPath(currentUrl);
      if (relPath) await deleteAdminMedia(token, relPath);

      const nextForm = {
        ...form,
        [group]: {
          ...form[group],
          [field]: "",
        },
      };
      setForm(nextForm);
      await saveAdminSettings(token, { [group]: nextForm[group] });
      onUpdated(nextForm);
      await openModal({
        title: "Gambar direset",
        message: "Pengaturan gambar telah dikembalikan ke bawaan.",
      });
    } catch (err) {
      onError(err);
    }
  };

  const heroPreview =
    resolveMediaUrl(form.hero.background_url, PUBLIC_API_URL) || "/assets/images/hero-bg.webp";
  const logoPreview =
    resolveMediaUrl(form.branding.logo_url, PUBLIC_API_URL) || "/assets/images/logo-civilion.jpg";
  const collabPreview =
    resolveMediaUrl(form.branding.collaborator_logo_url, PUBLIC_API_URL) ||
    "/assets/images/logo-civilion.jpg";

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-light">
            Kontrol Halaman
          </p>
          <h2 className="mt-1 font-display text-[clamp(44px,6vw,84px)] font-normal uppercase leading-[0.9] text-ink">
            SETTINGS.
          </h2>
          <p className="mt-2 max-w-[460px] text-sm text-muted-light">
            Ubah teks hero, rilisan, branding, dan footer tanpa menyentuh kode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasUnsavedChanges ? (
            <span className="border border-crimson-dark/40 bg-crimson-dark/10 px-3 py-2 text-xs font-semibold text-crimson-dark">
              Perubahan belum disimpan
            </span>
          ) : null}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveAll()}
            className="min-h-[44px] bg-ink px-6 text-xs font-bold uppercase tracking-[0.08em] text-ivory hover:bg-crimson-dark disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan semua"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <fieldset className="grid min-w-0 gap-4 border border-line-light bg-white/40 p-6">
          <legend className="px-2 font-display text-2xl uppercase text-ink">Hero</legend>

          <div className="border border-line-light bg-ink">
            <img
              src={heroPreview}
              alt="Preview background hero"
              width={640}
              height={220}
              className="h-44 w-full object-cover"
            />
            <p className="m-0 border-t border-ivory/15 px-3 py-1.5 text-[11px] uppercase tracking-[0.08em] text-muted-dark">
              Preview background hero saat ini
            </p>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="hero-bg-url" className="text-xs font-bold uppercase tracking-[0.05em]">
              Background URL
            </label>
            <input
              id="hero-bg-url"
              value={form.hero.background_url}
              onChange={(e) =>
                setForm((p) => ({ ...p, hero: { ...p.hero, background_url: e.target.value } }))
              }
              className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <label className="relative inline-flex min-h-[44px] flex-1 items-center justify-center border border-dashed border-crimson-dark px-3 text-xs font-bold uppercase tracking-[0.06em] text-crimson-dark hover:bg-crimson-dark/5">
              <span>
                {uploadingField === "hero.background_url" ? "Mengupload..." : "Upload background"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploadingField !== null}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadImage(file, "hero", "background_url");
                  e.target.value = "";
                }}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleDeleteImage("hero", "background_url")}
              className="min-h-[44px] border border-crimson-dark px-4 text-xs font-bold uppercase tracking-[0.06em] text-crimson-dark hover:bg-crimson-dark hover:text-ivory"
            >
              Reset foto
            </button>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="hero-eyebrow" className="text-xs font-bold uppercase tracking-[0.05em]">
              Eyebrow
            </label>
            <input
              id="hero-eyebrow"
              value={form.hero.eyebrow}
              onChange={(e) =>
                setForm((p) => ({ ...p, hero: { ...p.hero, eyebrow: e.target.value } }))
              }
              className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label htmlFor="hero-title" className="text-xs font-bold uppercase tracking-[0.05em]">
                Judul utama
              </label>
              <input
                id="hero-title"
                value={form.hero.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, hero: { ...p.hero, title: e.target.value } }))
                }
                className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
              />
            </div>

            <div className="grid gap-1.5">
              <label
                htmlFor="hero-emphasis"
                className="text-xs font-bold uppercase tracking-[0.05em]"
              >
                Judul emphasis
              </label>
              <input
                id="hero-emphasis"
                value={form.hero.title_emphasis}
                onChange={(e) =>
                  setForm((p) => ({ ...p, hero: { ...p.hero, title_emphasis: e.target.value } }))
                }
                className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label
              htmlFor="hero-description"
              className="text-xs font-bold uppercase tracking-[0.05em]"
            >
              Deskripsi
            </label>
            <textarea
              id="hero-description"
              rows={3}
              value={form.hero.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, hero: { ...p.hero, description: e.target.value } }))
              }
              className="rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
            />
          </div>

          <div className="grid gap-1.5">
            <label
              htmlFor="hero-location"
              className="text-xs font-bold uppercase tracking-[0.05em]"
            >
              Lokasi
            </label>
            <input
              id="hero-location"
              value={form.hero.location}
              onChange={(e) =>
                setForm((p) => ({ ...p, hero: { ...p.hero, location: e.target.value } }))
              }
              className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
            />
          </div>
        </fieldset>

        <div className="grid gap-6">
          <fieldset className="grid min-w-0 gap-4 border border-line-light bg-white/40 p-6">
            <legend className="px-2 font-display text-2xl uppercase text-ink">Rilisan</legend>

            <div className="grid gap-1.5">
              <label
                htmlFor="release-eyebrow"
                className="text-xs font-bold uppercase tracking-[0.05em]"
              >
                Eyebrow
              </label>
              <input
                id="release-eyebrow"
                value={form.release.eyebrow}
                onChange={(e) =>
                  setForm((p) => ({ ...p, release: { ...p.release, eyebrow: e.target.value } }))
                }
                className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label
                  htmlFor="release-title"
                  className="text-xs font-bold uppercase tracking-[0.05em]"
                >
                  Judul
                </label>
                <input
                  id="release-title"
                  value={form.release.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, release: { ...p.release, title: e.target.value } }))
                  }
                  className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
                />
              </div>

              <div className="grid gap-1.5">
                <label
                  htmlFor="release-emphasis"
                  className="text-xs font-bold uppercase tracking-[0.05em]"
                >
                  Baris kedua
                </label>
                <input
                  id="release-emphasis"
                  value={form.release.title_emphasis}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      release: { ...p.release, title_emphasis: e.target.value },
                    }))
                  }
                  className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label
                  htmlFor="cover-label"
                  className="text-xs font-bold uppercase tracking-[0.05em]"
                >
                  Label cover
                </label>
                <input
                  id="cover-label"
                  value={form.release.cover_label}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      release: { ...p.release, cover_label: e.target.value },
                    }))
                  }
                  className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
                />
              </div>

              <div className="grid gap-1.5">
                <label
                  htmlFor="cover-title"
                  className="text-xs font-bold uppercase tracking-[0.05em]"
                >
                  Judul cover
                </label>
                <input
                  id="cover-title"
                  value={form.release.cover_title}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      release: { ...p.release, cover_title: e.target.value },
                    }))
                  }
                  className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="grid min-w-0 gap-4 border border-line-light bg-white/40 p-6">
            <legend className="px-2 font-display text-2xl uppercase text-ink">
              Branding & Footer
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <div className="grid h-28 place-items-center border border-line-light bg-[#e5e0d5]">
                  <img
                    src={logoPreview}
                    alt="Preview logo utama"
                    width={88}
                    height={88}
                    className="h-20 w-20 rounded-full object-contain"
                  />
                </div>
                <div className="flex gap-2">
                  <label className="relative inline-flex min-h-[44px] flex-1 items-center justify-center border border-dashed border-crimson-dark px-2 text-xs font-bold uppercase tracking-[0.05em] text-crimson-dark hover:bg-crimson-dark/5">
                    <span>
                      {uploadingField === "branding.logo_url" ? "Upload..." : "Logo utama"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadImage(file, "branding", "logo_url");
                        e.target.value = "";
                      }}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleDeleteImage("branding", "logo_url")}
                    className="min-h-[44px] border border-crimson-dark px-3 text-xs font-bold uppercase tracking-[0.05em] text-crimson-dark hover:bg-crimson-dark hover:text-ivory"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="grid gap-2">
                <div className="grid h-28 place-items-center border border-line-light bg-[#e5e0d5]">
                  <img
                    src={collabPreview}
                    alt="Preview logo kolaborator"
                    width={88}
                    height={88}
                    className="h-20 w-20 rounded-full object-contain"
                  />
                </div>
                <div className="flex gap-2">
                  <label className="relative inline-flex min-h-[44px] flex-1 items-center justify-center border border-dashed border-crimson-dark px-2 text-xs font-bold uppercase tracking-[0.05em] text-crimson-dark hover:bg-crimson-dark/5">
                    <span>
                      {uploadingField === "branding.collaborator_logo_url"
                        ? "Upload..."
                        : "Kolaborator"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadImage(file, "branding", "collaborator_logo_url");
                        e.target.value = "";
                      }}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleDeleteImage("branding", "collaborator_logo_url")}
                    className="min-h-[44px] border border-crimson-dark px-3 text-xs font-bold uppercase tracking-[0.05em] text-crimson-dark hover:bg-crimson-dark hover:text-ivory"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-1.5">
              <label
                htmlFor="branding-source"
                className="text-xs font-bold uppercase tracking-[0.05em]"
              >
                URL Instagram
              </label>
              <input
                id="branding-source"
                type="url"
                value={form.branding.source_url}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    branding: { ...p.branding, source_url: e.target.value },
                  }))
                }
                className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
              />
            </div>

            <div className="grid gap-1.5">
              <label
                htmlFor="footer-text"
                className="text-xs font-bold uppercase tracking-[0.05em]"
              >
                Teks footer
              </label>
              <input
                id="footer-text"
                value={form.footer.text}
                onChange={(e) =>
                  setForm((p) => ({ ...p, footer: { ...p.footer, text: e.target.value } }))
                }
                className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
              />
            </div>
          </fieldset>
        </div>
      </div>
    </div>
  );
}
