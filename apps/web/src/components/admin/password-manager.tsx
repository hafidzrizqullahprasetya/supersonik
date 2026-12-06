"use client";

import { type FormEvent, useState } from "react";
import { changeAdminPassword } from "@/lib/api";
import type { ToastNotice } from "./admin-dashboard";
import { AlertIcon, EyeIcon, EyeOffIcon } from "./admin-icons";

interface PasswordManagerProps {
  token: string;
  adminEmail: string;
  onNotify: (notice: ToastNotice) => void;
  onError: (err: unknown) => void;
}

export function PasswordManager({ token, adminEmail, onNotify, onError }: PasswordManagerProps) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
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
      onNotify({
        tone: "success",
        message:
          "Password admin berhasil diperbarui. Gunakan password baru untuk login berikutnya.",
      });
    } catch (err) {
      onError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const inputType = showPasswords ? "text" : "password";

  return (
    <div className="max-w-[540px]">
      <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em] text-admin-ink">Keamanan</h1>
      <p className="mt-1 text-sm text-muted-light">
        Ganti password akun <strong className="font-medium text-admin-ink">{adminEmail}</strong>.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 overflow-hidden rounded-xl border border-line-light bg-white"
      >
        <div className="grid gap-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="m-0 text-base font-semibold text-admin-ink">Ganti Password</h2>
            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-light px-3 text-xs font-medium text-muted-light hover:text-admin-ink"
            >
              {showPasswords ? (
                <EyeOffIcon className="h-3.5 w-3.5" />
              ) : (
                <EyeIcon className="h-3.5 w-3.5" />
              )}
              <span>{showPasswords ? "Sembunyikan" : "Tampilkan"}</span>
            </button>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="old-password" className="text-[13px] font-medium text-admin-ink">
              Password lama
            </label>
            <input
              id="old-password"
              type={inputType}
              autoComplete="current-password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="new-password" className="text-[13px] font-medium text-admin-ink">
              Password baru
            </label>
            <input
              id="new-password"
              type={inputType}
              autoComplete="new-password"
              minLength={8}
              required
              placeholder="Minimal 8 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="confirm-password" className="text-[13px] font-medium text-admin-ink">
              Ulangi password baru
            </label>
            <input
              id="confirm-password"
              type={inputType}
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-10 rounded-lg border border-line-light bg-white px-3 text-sm text-admin-ink focus:border-crimson-dark focus:outline-none"
            />
          </div>

          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] text-[#991b1b]"
            >
              <AlertIcon className="mt-0.5" />
              <span>{formError}</span>
            </div>
          ) : null}
        </div>

        <div className="border-t border-line-light bg-admin-bg/50 px-6 py-3.5">
          <button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-lg bg-admin-ink px-5 text-sm font-medium text-white transition-colors hover:bg-crimson-dark disabled:opacity-60"
          >
            {submitting ? "Menyimpan..." : "Perbarui password"}
          </button>
        </div>
      </form>
    </div>
  );
}
