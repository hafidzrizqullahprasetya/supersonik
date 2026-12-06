"use client";

import {
  type AudioType,
  type Chant,
  extractMediaPath,
  normalizeBrandText,
  resolveMediaUrl,
} from "@civilion/shared";
import { type FormEvent, useRef, useState } from "react";
import {
  createAdminChant,
  deleteAdminChant,
  deleteAdminMedia,
  updateAdminChant,
  uploadAdminMedia,
} from "@/lib/api";
import { PUBLIC_API_URL } from "@/lib/defaults";
import type { ModalConfig } from "./confirm-modal";

const MAX_AUDIO_BYTES = 50 * 1024 * 1024;

interface ChantsManagerProps {
  token: string;
  chants: Chant[];
  onRefresh: () => Promise<void>;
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

export function ChantsManager({
  token,
  chants,
  onRefresh,
  onError,
  openModal,
}: ChantsManagerProps) {
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingDeletePaths, setPendingDeletePaths] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLFormElement>(null);

  const publishedCount = chants.filter((c) => c.published).length;
  const draftCount = chants.length - publishedCount;

  const scrollEditorIntoView = () => {
    window.setTimeout(() => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      editorRef.current?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    }, 60);
  };

  const openEditor = (chant: Chant | null) => {
    setPendingDeletePaths([]);
    if (!chant) {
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
      scrollEditorIntoView();
      return;
    }

    const normalizedType: AudioType =
      chant.audio_type === "audio/wav" ||
      chant.audio_type === "audio/ogg" ||
      chant.audio_type === "audio/mp4" ||
      chant.audio_type === "audio/webm"
        ? chant.audio_type
        : "audio/mpeg";

    setEditor({
      id: chant.id,
      title: chant.title,
      sortOrder: chant.sort_order,
      audioUrl: chant.audio_url ?? "",
      originalAudioUrl: chant.audio_url ?? "",
      audioType: normalizedType,
      published: chant.published,
      lyricsText: (chant.lyrics || []).join("\n"),
    });
    scrollEditorIntoView();
  };

  const handleUploadAudio = async (file: File) => {
    if (!editor) return;
    if (file.size > MAX_AUDIO_BYTES) {
      await openModal({
        title: "File terlalu besar",
        message: "Ukuran maksimal audio adalah 50 MB.",
        tone: "danger",
      });
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadAdminMedia(token, file, "audio");
      const previousPath = extractMediaPath(editor.audioUrl);
      if (previousPath && editor.audioUrl !== editor.originalAudioUrl) {
        await deleteAdminMedia(token, previousPath).catch(() => {});
      }

      const detectedType: AudioType =
        uploaded.mimetype === "audio/wav" ||
        uploaded.mimetype === "audio/ogg" ||
        uploaded.mimetype === "audio/mp4" ||
        uploaded.mimetype === "audio/webm"
          ? uploaded.mimetype
          : "audio/mpeg";

      setEditor((prev) =>
        prev
          ? {
              ...prev,
              audioUrl: uploaded.url,
              audioType: detectedType,
            }
          : null,
      );
      await openModal({
        title: "Audio diupload",
        message: "Tekan Simpan chant untuk menyimpan tautan audio ini.",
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
      title: "Lepas audio?",
      message:
        "Audio akan dilepas dari chant ini dan dihapus dari server setelah Anda menekan Simpan chant.",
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

      if (editor.id) {
        await updateAdminChant(token, editor.id, payload);
      } else {
        await createAdminChant(token, payload);
      }

      const toDelete = new Set(pendingDeletePaths);
      const oldPath = extractMediaPath(editor.originalAudioUrl);
      if (oldPath && editor.originalAudioUrl !== editor.audioUrl.trim()) {
        toDelete.add(oldPath);
      }
      for (const relPath of toDelete) {
        await deleteAdminMedia(token, relPath).catch(() => {});
      }

      setPendingDeletePaths([]);
      setEditor(null);
      await onRefresh();
      await openModal({
        title: "Chant tersimpan",
        message: "Judul, audio, lirik, urutan, dan status publikasi berhasil diperbarui.",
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
      title: "Hapus chant?",
      message:
        "Data chant, lirik, dan berkas audio terkait yang tidak dipakai chant lain akan dihapus permanen.",
      tone: "danger",
      confirm: true,
      confirmLabel: "Hapus",
    });
    if (!ok) return;

    setSaving(true);
    try {
      await deleteAdminChant(token, editor.id);
      setEditor(null);
      await onRefresh();
      await openModal({
        title: "Chant terhapus",
        message: "Chant telah dihapus dari database.",
      });
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  };

  const previewUrl = editor?.audioUrl ? resolveMediaUrl(editor.audioUrl, PUBLIC_API_URL) : "";

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-light">
            Perpustakaan Chant
          </p>
          <h2 className="mt-1 font-display text-[clamp(44px,6vw,84px)] font-normal uppercase leading-[0.9] text-ink">
            CHANTS.
          </h2>
          <p className="mt-2 max-w-[460px] text-sm text-muted-light">
            {publishedCount} tayang
            {draftCount > 0 ? `, ${draftCount} draft` : ""}. Pilih lagu untuk mengubah audio, lirik,
            dan urutan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openEditor(null)}
          className="min-h-[44px] bg-ink px-5 text-xs font-bold uppercase tracking-[0.08em] text-ivory hover:bg-crimson-dark"
        >
          Tambah chant
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(300px,0.92fr)_minmax(360px,1.08fr)]">
        <div className="order-2 border-t-2 border-ink lg:order-1">
          {chants.length === 0 ? (
            <p className="py-8 text-sm text-muted-light">
              Belum ada chant di database. Klik Tambah chant untuk membuat entri pertama.
            </p>
          ) : (
            chants.map((chant, idx) => {
              const selected = editor?.id === chant.id;
              return (
                <div
                  key={chant.id}
                  className={`grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line-light py-3.5 pl-3 transition-colors ${
                    selected
                      ? "border-l-[3px] border-l-crimson-dark bg-white/50 text-crimson-dark"
                      : "border-l-[3px] border-l-transparent text-ink"
                  }`}
                >
                  <span className="text-xs font-semibold tabular-nums text-muted-light">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <strong className="block truncate font-serif text-lg font-normal">
                      {normalizeBrandText(chant.title)}
                    </strong>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`inline-block border px-1.5 py-0.5 font-semibold uppercase tracking-[0.06em] ${
                          chant.published
                            ? "border-ink/25 bg-ink/5 text-ink"
                            : "border-crimson-dark/40 bg-crimson-dark/10 text-crimson-dark"
                        }`}
                      >
                        {chant.published ? "Tayang" : "Draft"}
                      </span>
                      <span className="text-muted-light">
                        Urutan {chant.sort_order}
                        {chant.audio_url ? "" : " · Tanpa audio"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-current={selected ? "true" : undefined}
                    onClick={() => openEditor(chant)}
                    className={`min-h-[44px] border px-3.5 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                      selected
                        ? "border-crimson-dark bg-crimson-dark text-ivory"
                        : "border-line-light text-ink hover:border-ink hover:bg-ink hover:text-ivory"
                    }`}
                  >
                    {selected ? "Aktif" : "Edit"}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="order-1 lg:order-2 lg:sticky lg:top-6">
          {editor ? (
            <form
              ref={editorRef}
              onSubmit={handleSubmit}
              className="grid gap-4 border border-line-light bg-white/55 p-6"
            >
              <div className="mb-1 flex items-start justify-between gap-4 border-b border-line-light pb-4">
                <div>
                  <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-light">
                    Editor Chant
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-normal text-ink">
                    {editor.id ? "Edit chant" : "Chant baru"}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Tutup editor"
                  onClick={() => setEditor(null)}
                  className="min-h-[44px] min-w-[44px] border border-line-light text-lg text-ink hover:border-ink"
                >
                  ×
                </button>
              </div>

              <div className="grid gap-1.5">
                <label
                  htmlFor="chant-title"
                  className="text-xs font-bold uppercase tracking-[0.05em]"
                >
                  Judul
                </label>
                <input
                  id="chant-title"
                  required
                  value={editor.title}
                  onChange={(e) => setEditor((p) => (p ? { ...p, title: e.target.value } : null))}
                  className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <label
                    htmlFor="chant-order"
                    className="text-xs font-bold uppercase tracking-[0.05em]"
                  >
                    Urutan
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
                    className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
                  />
                </div>

                <div className="grid gap-1.5">
                  <label
                    htmlFor="chant-audio-type"
                    className="text-xs font-bold uppercase tracking-[0.05em]"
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
                    className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
                  >
                    <option value="audio/mpeg">MP3 (audio/mpeg)</option>
                    <option value="audio/wav">WAV (audio/wav)</option>
                    <option value="audio/ogg">OGG (audio/ogg)</option>
                    <option value="audio/mp4">M4A (audio/mp4)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-1.5">
                <label
                  htmlFor="chant-audio-url"
                  className="text-xs font-bold uppercase tracking-[0.05em]"
                >
                  Audio URL
                </label>
                <input
                  id="chant-audio-url"
                  type="text"
                  placeholder="/media/audio/... atau https://..."
                  value={editor.audioUrl}
                  onChange={(e) =>
                    setEditor((p) => (p ? { ...p, audioUrl: e.target.value } : null))
                  }
                  className="min-h-[44px] rounded-[2px] border border-line-light bg-white/80 px-3 py-2 text-sm text-ink"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="relative inline-flex min-h-[44px] flex-1 items-center justify-center border border-dashed border-crimson-dark px-4 text-xs font-bold uppercase tracking-[0.06em] text-crimson-dark hover:bg-crimson-dark/5">
                  <span>{uploading ? "Mengupload..." : "Upload audio (MP3/WAV)"}</span>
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
                <button
                  type="button"
                  disabled={!editor.audioUrl}
                  onClick={() => void handleRemoveAudio()}
                  className="min-h-[44px] border border-crimson-dark px-4 text-xs font-bold uppercase tracking-[0.06em] text-crimson-dark hover:bg-crimson-dark hover:text-ivory disabled:opacity-40"
                >
                  Lepas audio
                </button>
              </div>

              {previewUrl ? (
                <audio controls preload="none" src={previewUrl} className="h-10 w-full" />
              ) : null}

              <label className="flex min-h-[44px] items-center gap-2.5 text-xs font-bold uppercase tracking-[0.05em] text-ink">
                <input
                  type="checkbox"
                  checked={editor.published}
                  onChange={(e) =>
                    setEditor((p) => (p ? { ...p, published: e.target.checked } : null))
                  }
                  className="h-4 w-4 accent-crimson-dark"
                />
                <span>Tampilkan di website publik</span>
              </label>

              <div className="grid gap-1.5">
                <label
                  htmlFor="chant-lyrics"
                  className="text-xs font-bold uppercase tracking-[0.05em]"
                >
                  Lirik{" "}
                  <span className="font-normal normal-case text-muted-light">
                    (satu baris per baris lirik)
                  </span>
                </label>
                <textarea
                  id="chant-lyrics"
                  rows={12}
                  placeholder="Tulis lirik di sini..."
                  value={editor.lyricsText}
                  onChange={(e) =>
                    setEditor((p) => (p ? { ...p, lyricsText: e.target.value } : null))
                  }
                  className="w-full rounded-[2px] border border-line-light bg-white/80 px-3 py-2.5 text-sm leading-relaxed text-ink"
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line-light pt-4">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="min-h-[44px] bg-ink px-6 text-xs font-bold uppercase tracking-[0.08em] text-ivory hover:bg-crimson-dark disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan chant"}
                </button>
                {editor.id ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDeleteChant()}
                    className="min-h-[44px] border border-crimson-dark px-5 text-xs font-bold uppercase tracking-[0.08em] text-crimson-dark hover:bg-crimson-dark hover:text-ivory disabled:opacity-60"
                  >
                    Hapus chant
                  </button>
                ) : null}
              </div>
            </form>
          ) : (
            <div className="border border-line-light bg-white/40 p-7">
              <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-light">
                Editor Chant
              </p>
              <h3 className="mt-2 font-serif text-2xl font-normal text-ink">
                Pilih lagu untuk diedit
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-light">
                Tekan tombol <strong className="text-ink">Edit</strong> pada salah satu chant di
                daftar untuk mengubah lirik, urutan, atau mengganti berkas audio.
              </p>
              <button
                type="button"
                onClick={() => openEditor(null)}
                className="mt-5 min-h-[44px] border border-ink px-5 text-xs font-bold uppercase tracking-[0.08em] text-ink hover:bg-ink hover:text-ivory"
              >
                Buat chant baru
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
