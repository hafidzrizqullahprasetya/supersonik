"use client";

import { type FormEvent, useState } from "react";
import { changeAdminPassword } from "@/lib/api";
import type { ModalConfig } from "./confirm-modal";

interface PasswordManagerProps {
  token: string;
  adminEmail: string;
  onError: (err: unknown) => void;
  openModal: (config: ModalConfig) => Promise<boolean>;
}

export function PasswordManager({ token, adminEmail, onError, openModal }: PasswordManagerProps) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (newPassword.length < 8) {
      setFormError("Password baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError("Konfirmasi password baru tidak sama.");
      return;
    }

    setSubmitting(true);
    try {
      await changeAdminPassword(token, { oldPassword, newPassword });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await openModal({
        title: "Password diperbarui",
        message: "Password admin berhasil diganti. Gunakan password baru untuk login berikutnya.",
      });
    } catch (err) {
      onError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[520px]">
      <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-light">
        Keamanan Akun
      </p>
      <h2 className="mt-1 font-display text-[clamp(44px,6vw,78px)] font-normal uppercase leading-[0.9] text-ink">
        GANTI PASSWORD.
      </h2>
      <p className="mt-2 text-sm text-muted-light">
        Masuk sebagai <strong className="text-ink">{adminEmail}</strong>. Gunakan password unik
        minimal 8 karakter.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 grid gap-4 border border-line-light bg-white/45 p-6"
      >
        <div className="grid gap-1.5">
          <label htmlFor="old-password" className="text-xs font-bold uppercase tracking-[0.05em]">
            Password lama
          </label>
          <input
            id="old-password"
            type="password"
            autoComplete="current-password"
            required
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            className="min-h-[44px] rounded-[2px] border border-line-light bg-white/70 px-3 py-2 text-sm text-ink"
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="new-password" className="text-xs font-bold uppercase tracking-[0.05em]">
            Password baru (minimal 8 karakter)
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="min-h-[44px] rounded-[2px] border border-line-light bg-white/70 px-3 py-2 text-sm text-ink"
          />
        </div>

        <div className="grid gap-1.5">
          <label
            htmlFor="confirm-password"
            className="text-xs font-bold uppercase tracking-[0.05em]"
          >
            Ulangi password baru
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="min-h-[44px] rounded-[2px] border border-line-light bg-white/70 px-3 py-2 text-sm text-ink"
          />
        </div>

        {formError ? (
          <p
            role="alert"
            className="m-0 border-l-2 border-crimson-dark bg-crimson-dark/10 px-3 py-2 text-xs font-medium text-crimson-dark"
          >
            {formError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 min-h-[44px] bg-ink px-6 text-xs font-bold uppercase tracking-[0.08em] text-ivory hover:bg-crimson-dark disabled:opacity-60"
        >
          {submitting ? "Menyimpan..." : "Perbarui password"}
        </button>
      </form>
    </div>
  );
}
