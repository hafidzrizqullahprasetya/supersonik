"use client";

import { extractMediaPath, resolveMediaUrl, type SiteSettings } from "@civilion/shared";
import { useEffect, useMemo, useState } from "react";
import { deleteAdminMedia, saveAdminSettings, uploadAdminMedia } from "@/lib/api";
import { mergeWithDefaultSettings, PUBLIC_API_URL } from "@/lib/defaults";
import type { ToastNotice } from "./admin-dashboard";
import { TrashIcon, UploadIcon } from "./admin-icons";
import type { ModalConfig } from "./confirm-modal";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

interface SettingsManagerProps {
  token: string;
  initialSettings: SiteSettings;
  onUpdated: (next: SiteSettings) => void;
  onNotify: (notice: ToastNotice) => void;
  onError: (err: unknown) => void;
  openModal: (config: ModalConfig) => Promise<boolean>;
}

export function SettingsManager({
  token,
  initialSettings,
  onUpdated,
  onNotify,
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
      onNotify({ tone: "success", message: "Pengaturan situs berhasil disimpan." });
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
      onNotify({ tone: "error", message: "Ukuran maksimal gambar adalah 15 MB." });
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
      onNotify({ tone: "success", message: "Gambar berhasil diupload dan diterapkan." });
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
      title: "Reset gambar ke bawaan?",
      message: "Gambar kustom akan dihapus dari server dan situs kembali memakai aset bawaan.",
      tone: "danger",
      confirm: true,
      confirmLabel: "Reset gambar",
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
      onNotify({ tone: "success", message: "Gambar dikembalikan ke bawaan." });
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em] text-admin-ink">
            Pengaturan Situs
          </h1>
          <p className="mt-1 text-sm text-muted-light">
            Atur teks hero, rilisan, logo, dan tautan yang tampil di halaman utama.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasUnsavedChanges ? (
            <span className="rounded-md border border-[#fde68a] bg-[#fef3c7] px-2.5 py-1 text-xs font-medium text-[#92400e]">
              Perubahan belum disimpan
            </span>
          ) : null}
          <button
            type="button"
            disabled={saving || !hasUnsavedChanges}
            onClick={() => void handleSaveAll()}
            className="h-10 rounded-lg bg-admin-ink px-5 text-sm font-medium text-white transition-colors hover:bg-crimson-dark disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan pengaturan"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-line-light bg-white p-6">
          <h2 className="m-0 text-base font-semibold text-admin-ink">Hero</h2>
          <p className="mt-1 text-xs text-muted-light">
            Foto latar dan teks pembuka di bagian paling atas halaman utama.
          </p>

          <div className="mt-5 grid gap-4">
            <div className="overflow-hidden rounded-lg border border-line-light bg-ink">
              <img
                src={heroPreview}
                alt="Preview background hero"
                width={640}
                height={220}
                className="h-44 w-full object-cover"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-line-light bg-admin-bg px-3.5 text-sm font-medium text-admin-ink transition-colors hover:border-admin-ink">
                <UploadIcon />
                <span>
                  {uploadingField === "hero.background_url" ? "Mengupload..." : "Upload foto hero"}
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
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#fecaca] bg-white px-3.5 text-sm font-medium text-crimson-dark transition-colors hover:bg-[#fef2f2]"
              >
                <TrashIcon />
                <span>Reset</span>
              </button>
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="hero-bg-url" className="text-[13px] font-medium text-admin-ink">
                URL gambar latar
              </label>
              <input
                id="hero-bg-url"
                value={form.hero.background_url}
                onChange={(e) =>
                  setForm((p) => ({ ...p, hero: { ...p.hero, background_url: e.target.value } }))
                }
                className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="hero-eyebrow" className="text-[13px] font-medium text-admin-ink">
                Baris info atas
              </label>
              <input
                id="hero-eyebrow"
                value={form.hero.eyebrow}
                onChange={(e) =>
                  setForm((p) => ({ ...p, hero: { ...p.hero, eyebrow: e.target.value } }))
                }
                className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label htmlFor="hero-title" className="text-[13px] font-medium text-admin-ink">
                  Judul utama
                </label>
                <input
                  id="hero-title"
                  value={form.hero.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, hero: { ...p.hero, title: e.target.value } }))
                  }
                  className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="hero-emphasis" className="text-[13px] font-medium text-admin-ink">
                  Judul baris kedua (outline)
                </label>
                <input
                  id="hero-emphasis"
                  value={form.hero.title_emphasis}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, hero: { ...p.hero, title_emphasis: e.target.value } }))
                  }
                  className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="hero-description" className="text-[13px] font-medium text-admin-ink">
                Deskripsi
              </label>
              <textarea
                id="hero-description"
                rows={3}
                value={form.hero.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, hero: { ...p.hero, description: e.target.value } }))
                }
                className="rounded-lg border border-line-light bg-white px-3 py-2 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="hero-location" className="text-[13px] font-medium text-admin-ink">
                Lokasi / subjudul kanan atas
              </label>
              <input
                id="hero-location"
                value={form.hero.location}
                onChange={(e) =>
                  setForm((p) => ({ ...p, hero: { ...p.hero, location: e.target.value } }))
                }
                className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
              />
            </div>
          </div>
        </section>

        <div className="grid gap-6">
          <section className="rounded-xl border border-line-light bg-white p-6">
            <h2 className="m-0 text-base font-semibold text-admin-ink">Rilisan & Sampul</h2>
            <p className="mt-1 text-xs text-muted-light">
              Teks pada bagian koleksi chant dan sampul piringan merah.
            </p>

            <div className="mt-5 grid gap-4">
              <div className="grid gap-1.5">
                <label htmlFor="release-eyebrow" className="text-[13px] font-medium text-admin-ink">
                  Label bagian
                </label>
                <input
                  id="release-eyebrow"
                  value={form.release.eyebrow}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, release: { ...p.release, eyebrow: e.target.value } }))
                  }
                  className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <label htmlFor="release-title" className="text-[13px] font-medium text-admin-ink">
                    Judul rilisan
                  </label>
                  <input
                    id="release-title"
                    value={form.release.title}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, release: { ...p.release, title: e.target.value } }))
                    }
                    className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                  />
                </div>
                <div className="grid gap-1.5">
                  <label
                    htmlFor="release-emphasis"
                    className="text-[13px] font-medium text-admin-ink"
                  >
                    Baris kedua (opsional)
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
                    className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <label htmlFor="cover-label" className="text-[13px] font-medium text-admin-ink">
                    Label atas sampul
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
                    className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                  />
                </div>
                <div className="grid gap-1.5">
                  <label htmlFor="cover-title" className="text-[13px] font-medium text-admin-ink">
                    Judul sampul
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
                    className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line-light bg-white p-6">
            <h2 className="m-0 text-base font-semibold text-admin-ink">Branding & Footer</h2>
            <p className="mt-1 text-xs text-muted-light">
              Logo navigasi, logo komunitas, tautan Instagram, dan teks hak cipta footer.
            </p>

            <div className="mt-5 grid gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-2.5 rounded-lg border border-line-light bg-admin-bg/50 p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={logoPreview}
                      alt="Preview logo utama"
                      width={48}
                      height={48}
                      className="h-12 w-12 rounded-full border border-line-light bg-white object-contain"
                    />
                    <span className="text-[13px] font-medium text-admin-ink">Logo utama</span>
                  </div>
                  <div className="flex gap-2">
                    <label className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-line-light bg-white px-2.5 text-xs font-medium text-admin-ink hover:border-admin-ink">
                      <UploadIcon className="h-3.5 w-3.5" />
                      <span>{uploadingField === "branding.logo_url" ? "Upload..." : "Ganti"}</span>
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
                      className="h-9 rounded-lg border border-[#fecaca] bg-white px-3 text-xs font-medium text-crimson-dark hover:bg-[#fef2f2]"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="grid gap-2.5 rounded-lg border border-line-light bg-admin-bg/50 p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={collabPreview}
                      alt="Preview logo kolaborator"
                      width={48}
                      height={48}
                      className="h-12 w-12 rounded-full border border-line-light bg-white object-contain"
                    />
                    <span className="text-[13px] font-medium text-admin-ink">Kolaborator</span>
                  </div>
                  <div className="flex gap-2">
                    <label className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-line-light bg-white px-2.5 text-xs font-medium text-admin-ink hover:border-admin-ink">
                      <UploadIcon className="h-3.5 w-3.5" />
                      <span>
                        {uploadingField === "branding.collaborator_logo_url"
                          ? "Upload..."
                          : "Ganti"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        disabled={uploadingField !== null}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file)
                            void handleUploadImage(file, "branding", "collaborator_logo_url");
                          e.target.value = "";
                        }}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleDeleteImage("branding", "collaborator_logo_url")}
                      className="h-9 rounded-lg border border-[#fecaca] bg-white px-3 text-xs font-medium text-crimson-dark hover:bg-[#fef2f2]"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="branding-source" className="text-[13px] font-medium text-admin-ink">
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
                  className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                />
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="footer-text" className="text-[13px] font-medium text-admin-ink">
                  Teks footer
                </label>
                <input
                  id="footer-text"
                  value={form.footer.text}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, footer: { ...p.footer, text: e.target.value } }))
                  }
                  className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
