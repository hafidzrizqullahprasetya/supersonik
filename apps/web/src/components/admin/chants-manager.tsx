"use client";

import {
  type AudioType,
  type Chant,
  extractMediaPath,
  normalizeBrandText,
  resolveMediaUrl,
} from "@civilion/shared";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  createAdminChant,
  deleteAdminChant,
  deleteAdminMedia,
  updateAdminChant,
  uploadAdminMedia,
} from "@/lib/api";
import { PUBLIC_API_URL } from "@/lib/defaults";
import type { ToastNotice } from "./admin-dashboard";
import {
  ArrowLeftIcon,
  CloseIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from "./admin-icons";
import type { ModalConfig } from "./confirm-modal";

const MAX_AUDIO_BYTES = 50 * 1024 * 1024;

interface ChantsManagerProps {
  token: string;
  chants: Chant[];
  onRefresh: () => Promise<void>;
  onNotify: (notice: ToastNotice) => void;
  onError: (err: unknown) => void;
  openModal: (config: ModalConfig) => Promise<boolean>;
}

interface EditorState {
  id: string | null;
  title: string;
  sortOrder: number;
  audioUrl: string;
  originalAudioUrl: string;
  audioType: AudioType;
  published: boolean;
  lyricsText: string;
}

type StatusFilter = "all" | "published" | "draft";

function toAudioType(raw: string | undefined): AudioType {
  if (raw === "audio/wav" || raw === "audio/ogg" || raw === "audio/mp4" || raw === "audio/webm") {
    return raw;
  }
  return "audio/mpeg";
}

function buildEditorFromChant(chant: Chant): EditorState {
  return {
    id: chant.id,
    title: chant.title,
    sortOrder: chant.sort_order,
    audioUrl: chant.audio_url ?? "",
    originalAudioUrl: chant.audio_url ?? "",
    audioType: toAudioType(chant.audio_type),
    published: chant.published,
    lyricsText: (chant.lyrics || []).join("\n"),
  };
}

export function ChantsManager({
  token,
  chants,
  onRefresh,
  onNotify,
  onError,
  openModal,
}: ChantsManagerProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [editor, setEditor] = useState<EditorState | null>(() =>
    chants[0] ? buildEditorFromChant(chants[0]) : null,
  );
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingDeletePaths, setPendingDeletePaths] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editor && chants[0]) {
      setEditor(buildEditorFromChant(chants[0]));
    }
  }, [chants, editor]);

  const publishedCount = useMemo(() => chants.filter((c) => c.published).length, [chants]);
  const draftCount = chants.length - publishedCount;

  const filteredChants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chants.filter((chant) => {
      if (statusFilter === "published" && !chant.published) return false;
      if (statusFilter === "draft" && chant.published) return false;
      if (!q) return true;
      return normalizeBrandText(chant.title).toLowerCase().includes(q);
    });
  }, [chants, query, statusFilter]);

  const openNewChant = () => {
    setPendingDeletePaths([]);
    setEditor({
      id: null,
      title: "",
      sortOrder: chants.length,
      audioUrl: "",
      originalAudioUrl: "",
      audioType: "audio/mpeg",
      published: true,
      lyricsText: "",
    });
    setMobileEditorOpen(true);
  };

  const openExistingChant = (chant: Chant) => {
    setPendingDeletePaths([]);
    setEditor(buildEditorFromChant(chant));
    setMobileEditorOpen(true);
  };

  const handleUploadAudio = async (file: File) => {
    if (!editor) return;
    if (file.size > MAX_AUDIO_BYTES) {
      onNotify({ tone: "error", message: "Ukuran maksimal audio adalah 50 MB." });
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadAdminMedia(token, file, "audio");
      const previousPath = extractMediaPath(editor.audioUrl);
      if (previousPath && editor.audioUrl !== editor.originalAudioUrl) {
        await deleteAdminMedia(token, previousPath).catch(() => {});
      }

      setEditor((prev) =>
        prev
          ? {
              ...prev,
              audioUrl: uploaded.url,
              audioType: toAudioType(uploaded.mimetype),
            }
          : null,
      );
      onNotify({
        tone: "success",
        message: "Audio berhasil diupload. Klik Simpan perubahan untuk mengaitkan ke chant.",
      });
    } catch (err) {
      onError(err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveAudio = async () => {
    if (!editor?.audioUrl) return;
    const ok = await openModal({
      title: "Lepas audio dari chant?",
      message:
        "Tautan audio akan dikosongkan dan berkas di server dihapus setelah Anda menekan Simpan perubahan.",
      tone: "danger",
      confirm: true,
      confirmLabel: "Lepas audio",
    });
    if (!ok) return;

    const mediaPath = extractMediaPath(editor.audioUrl);
    if (mediaPath) {
      setPendingDeletePaths((prev) => [...prev, mediaPath]);
    }
    setEditor((prev) => (prev ? { ...prev, audioUrl: "" } : null));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editor) return;

    setSaving(true);
    try {
      const payload = {
        title: editor.title.trim(),
        sort_order: editor.sortOrder,
        audio_url: editor.audioUrl.trim() || null,
        audio_type: editor.audioType,
        lyrics: editor.lyricsText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        published: editor.published,
      };

      const saved = editor.id
        ? await updateAdminChant(token, editor.id, payload)
        : await createAdminChant(token, payload);

      const toDelete = new Set(pendingDeletePaths);
      const oldPath = extractMediaPath(editor.originalAudioUrl);
      if (oldPath && editor.originalAudioUrl !== editor.audioUrl.trim()) {
        toDelete.add(oldPath);
      }
      for (const relPath of toDelete) {
        await deleteAdminMedia(token, relPath).catch(() => {});
      }

      setPendingDeletePaths([]);
      setEditor(buildEditorFromChant(saved));
      await onRefresh();
      onNotify({
        tone: "success",
        message: `Chant "${saved.title}" berhasil disimpan.`,
      });
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteChant = async () => {
    if (!editor?.id) return;
    const ok = await openModal({
      title: "Hapus chant ini?",
      message: `Chant "${editor.title}" beserta lirik dan berkas audio yang tidak dipakai chant lain akan dihapus permanen.`,
      tone: "danger",
      confirm: true,
      confirmLabel: "Hapus chant",
    });
    if (!ok) return;

    setSaving(true);
    try {
      await deleteAdminChant(token, editor.id);
      setEditor(null);
      setMobileEditorOpen(false);
      await onRefresh();
      onNotify({ tone: "success", message: "Chant berhasil dihapus." });
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  };

  const previewUrl = editor?.audioUrl ? resolveMediaUrl(editor.audioUrl, PUBLIC_API_URL) : "";
  const lyricLineCount = editor
    ? editor.lyricsText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean).length
    : 0;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em] text-admin-ink">Chants</h1>
          <p className="mt-1 text-sm text-muted-light">
            {publishedCount} tayang
            {draftCount > 0 ? `, ${draftCount} draft` : ""} dari total {chants.length} chant.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewChant}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-crimson-dark px-4 text-sm font-medium text-white transition-colors hover:bg-crimson"
        >
          <PlusIcon />
          <span>Tambah chant</span>
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(320px,0.92fr)_minmax(380px,1.08fr)]">
        <section
          aria-label="Daftar chant"
          className={`overflow-hidden rounded-xl border border-line-light bg-white ${
            mobileEditorOpen ? "hidden xl:block" : "block"
          }`}
        >
          <div className="space-y-3 border-b border-line-light bg-admin-bg/50 p-3.5">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-light" />
              <input
                type="search"
                aria-label="Cari judul chant"
                placeholder="Cari judul chant..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-10 w-full rounded-lg border border-line-light bg-white pl-9 pr-3 text-sm text-admin-ink placeholder:text-muted-light/70 focus:border-crimson-dark focus:outline-none"
              />
            </div>

            <fieldset className="m-0 flex items-center gap-1.5 border-0 p-0">
              <legend className="sr-only">Filter status</legend>
              {(
                [
                  { id: "all", label: `Semua (${chants.length})` },
                  { id: "published", label: `Tayang (${publishedCount})` },
                  { id: "draft", label: `Draft (${draftCount})` },
                ] as const
              ).map((option) => {
                const active = statusFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(option.id)}
                    className={`h-8 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-admin-ink bg-admin-ink text-white"
                        : "border-line-light bg-white text-muted-light hover:text-admin-ink"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </fieldset>
          </div>

          {filteredChants.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="m-0 text-sm font-medium text-admin-ink">
                {chants.length === 0 ? "Belum ada chant." : "Tidak ada chant yang cocok."}
              </p>
              <p className="mt-1 text-xs text-muted-light">
                {chants.length === 0
                  ? "Tambahkan chant pertama untuk menampilkannya di katalog publik."
                  : "Ubah kata kunci pencarian atau pilih filter Semua."}
              </p>
            </div>
          ) : (
            <ul className="m-0 max-h-[680px] list-none divide-y divide-line-light/75 overflow-y-auto p-0">
              {filteredChants.map((chant, idx) => {
                const selected = editor?.id === chant.id;
                return (
                  <li key={chant.id}>
                    <button
                      type="button"
                      aria-current={selected ? "true" : undefined}
                      onClick={() => openExistingChant(chant)}
                      className={`grid w-full grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                        selected ? "bg-[#fef2f2]" : "bg-white hover:bg-admin-bg/70"
                      }`}
                    >
                      <span className="text-xs font-medium tabular-nums text-muted-light">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`block truncate text-sm font-medium ${
                            selected ? "text-crimson-dark" : "text-admin-ink"
                          }`}
                        >
                          {normalizeBrandText(chant.title)}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-light">
                          Urutan {chant.sort_order} ·{" "}
                          {!chant.audio_url
                            ? "Tanpa audio"
                            : chant.audio_type === "audio/mpeg"
                              ? "MP3"
                              : chant.audio_type.replace("audio/", "").toUpperCase()}{" "}
                          · {chant.lyrics.length} baris
                        </span>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                          chant.published
                            ? "border-[#bbf7d0] bg-[#dcfce7] text-[#166534]"
                            : "border-line-light bg-admin-rail text-muted-light"
                        }`}
                      >
                        {chant.published ? "Tayang" : "Draft"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-label="Editor chant"
          className={`xl:sticky xl:top-6 ${mobileEditorOpen ? "block" : "hidden xl:block"}`}
        >
          {editor ? (
            <form
              onSubmit={handleSubmit}
              className="overflow-hidden rounded-xl border border-line-light bg-white"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line-light px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileEditorOpen(false)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-light px-2.5 text-xs font-medium text-admin-ink xl:hidden"
                  >
                    <ArrowLeftIcon className="h-3.5 w-3.5" />
                    <span>Daftar</span>
                  </button>
                  <h2 className="m-0 text-base font-semibold text-admin-ink">
                    {editor.id ? "Edit Chant" : "Chant Baru"}
                  </h2>
                </div>

                <button
                  type="button"
                  aria-label="Tutup editor"
                  onClick={() => {
                    setEditor(null);
                    setMobileEditorOpen(false);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-lg text-muted-light transition-colors hover:bg-admin-rail hover:text-admin-ink"
                >
                  <CloseIcon />
                </button>
              </div>

              <div className="grid gap-4 p-5">
                <div className="grid gap-1.5">
                  <label htmlFor="chant-title" className="text-[13px] font-medium text-admin-ink">
                    Judul chant
                  </label>
                  <input
                    id="chant-title"
                    required
                    placeholder="Contoh: Teknik Jaya"
                    value={editor.title}
                    onChange={(e) => setEditor((p) => (p ? { ...p, title: e.target.value } : null))}
                    className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <label htmlFor="chant-order" className="text-[13px] font-medium text-admin-ink">
                      Urutan tampil
                    </label>
                    <input
                      id="chant-order"
                      type="number"
                      min={0}
                      required
                      value={editor.sortOrder}
                      onChange={(e) =>
                        setEditor((p) => (p ? { ...p, sortOrder: Number(e.target.value) } : null))
                      }
                      className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm tabular-nums text-admin-ink focus:border-crimson-dark focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <label
                      htmlFor="chant-audio-type"
                      className="text-[13px] font-medium text-admin-ink"
                    >
                      Format audio
                    </label>
                    <select
                      id="chant-audio-type"
                      value={editor.audioType}
                      onChange={(e) =>
                        setEditor((p) =>
                          p ? { ...p, audioType: e.target.value as AudioType } : null,
                        )
                      }
                      className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                    >
                      <option value="audio/mpeg">MP3 (audio/mpeg)</option>
                      <option value="audio/wav">WAV (audio/wav)</option>
                      <option value="audio/ogg">OGG (audio/ogg)</option>
                      <option value="audio/mp4">M4A (audio/mp4)</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-2 rounded-lg border border-line-light bg-admin-bg/50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="chant-audio-url"
                      className="text-[13px] font-medium text-admin-ink"
                    >
                      Berkas Audio
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-light bg-white px-3 text-xs font-medium text-admin-ink transition-colors hover:border-admin-ink">
                        <UploadIcon className="h-3.5 w-3.5" />
                        <span>{uploading ? "Mengupload..." : "Upload audio"}</span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a"
                          disabled={uploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleUploadAudio(file);
                          }}
                          className="sr-only"
                        />
                      </label>
                      {editor.audioUrl ? (
                        <button
                          type="button"
                          onClick={() => void handleRemoveAudio()}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#fecaca] bg-white px-3 text-xs font-medium text-crimson-dark transition-colors hover:bg-[#fef2f2]"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                          <span>Lepas</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <input
                    id="chant-audio-url"
                    type="text"
                    placeholder="/media/audio/... atau https://..."
                    value={editor.audioUrl}
                    onChange={(e) =>
                      setEditor((p) => (p ? { ...p, audioUrl: e.target.value } : null))
                    }
                    className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
                  />

                  {previewUrl ? (
                    <audio controls preload="none" src={previewUrl} className="mt-1 h-10 w-full" />
                  ) : (
                    <p className="m-0 text-xs text-muted-light">
                      Belum ada audio terpasang. Format yang didukung: MP3, WAV, OGG, M4A (maks. 50
                      MB).
                    </p>
                  )}
                </div>

                <label className="flex min-h-[40px] items-center gap-2.5 text-sm font-medium text-admin-ink">
                  <input
                    type="checkbox"
                    checked={editor.published}
                    onChange={(e) =>
                      setEditor((p) => (p ? { ...p, published: e.target.checked } : null))
                    }
                    className="h-4 w-4 rounded accent-crimson-dark"
                  />
                  <span>Tampilkan di situs publik</span>
                </label>

                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="chant-lyrics"
                      className="text-[13px] font-medium text-admin-ink"
                    >
                      Lirik
                    </label>
                    <span className="text-xs tabular-nums text-muted-light">
                      {lyricLineCount} baris
                    </span>
                  </div>
                  <textarea
                    id="chant-lyrics"
                    rows={10}
                    placeholder="Satu baris per baris lirik..."
                    value={editor.lyricsText}
                    onChange={(e) =>
                      setEditor((p) => (p ? { ...p, lyricsText: e.target.value } : null))
                    }
                    className="w-full rounded-lg border border-line-light bg-white px-3.5 py-2.5 text-sm leading-relaxed text-admin-ink focus:border-crimson-dark focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-light bg-admin-bg/50 px-5 py-3.5">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="h-10 rounded-lg bg-admin-ink px-5 text-sm font-medium text-white transition-colors hover:bg-crimson-dark disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan perubahan"}
                </button>

                {editor.id ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDeleteChant()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#fecaca] bg-white px-4 text-sm font-medium text-crimson-dark transition-colors hover:bg-[#fef2f2] disabled:opacity-60"
                  >
                    <TrashIcon />
                    <span>Hapus chant</span>
                  </button>
                ) : null}
              </div>
            </form>
          ) : (
            <div className="rounded-xl border border-line-light bg-white p-8 text-center">
              <p className="m-0 text-base font-semibold text-admin-ink">Pilih chant dari daftar</p>
              <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted-light">
                Klik salah satu chant di sebelah kiri untuk mengedit lirik dan audio, atau buat
                chant baru.
              </p>
              <button
                type="button"
                onClick={openNewChant}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-admin-ink px-4 text-sm font-medium text-white hover:bg-crimson-dark"
              >
                <PlusIcon />
                <span>Tambah chant baru</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
