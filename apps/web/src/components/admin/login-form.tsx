"use client";

import { type FormEvent, useState } from "react";
import { type StoredSession, signInAdmin } from "@/lib/api";

interface LoginFormProps {
  onSuccess: (session: StoredSession) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await signInAdmin(email, password);
      onSuccess({ access_token: res.access_token, user: res.user });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Email atau password salah.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col justify-center px-6 py-12">
      <img
        src="/assets/images/logo-civilion.jpg"
        alt="Logo CIVILION 1949"
        width={120}
        height={120}
        className="mb-10 h-28 w-28 rounded-full object-contain"
      />
      <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-crimson-dark">
        Admin CIVILION 1949
      </p>
      <h1 className="mt-2 font-display text-[clamp(52px,10vw,108px)] font-normal uppercase leading-[0.88] tracking-[-0.02em] text-ink">
        ADMIN
        <br />
        <em className="text-outline-crimson not-italic">CIVILION.</em>
      </h1>
      <p className="mb-8 mt-5 max-w-[420px] text-sm leading-relaxed text-muted-light">
        Masuk untuk mengelola chant, lirik, berkas audio, branding, dan teks halaman publik.
      </p>

      <form onSubmit={handleSubmit} className="grid gap-5">
        <div className="grid gap-2">
          <label
            htmlFor="admin-email"
            className="text-xs font-bold uppercase tracking-[0.06em] text-ink"
          >
            Email
          </label>
          <input
            id="admin-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="admin@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-[44px] w-full rounded-[2px] border border-line-light bg-white/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted-light/70"
          />
        </div>

        <div className="grid gap-2">
          <label
            htmlFor="admin-password"
            className="text-xs font-bold uppercase tracking-[0.06em] text-ink"
          >
            Password
          </label>
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-[44px] w-full rounded-[2px] border border-line-light bg-white/60 px-3.5 py-2.5 text-sm text-ink"
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="m-0 border-l-2 border-crimson-dark bg-crimson-dark/10 px-3 py-2 text-xs font-medium text-crimson-dark"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 min-h-[48px] bg-ink px-5 text-xs font-bold uppercase tracking-[0.1em] text-ivory transition-colors hover:bg-crimson-dark disabled:opacity-60"
        >
          {submitting ? "Memproses..." : "Masuk"}
        </button>
      </form>
    </main>
  );
}
