"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { type StoredSession, signInAdmin } from "@/lib/api";
import { AlertIcon, ArrowLeftIcon, EyeIcon, EyeOffIcon } from "./admin-icons";

interface LoginFormProps {
  onSuccess: (session: StoredSession) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(380px,0.95fr)_1fr]">
      <aside className="relative isolate flex flex-col justify-between overflow-hidden bg-ink px-6 py-7 text-ivory lg:px-12 lg:py-11">
        <img
          src="/assets/images/hero-bg.webp"
          alt=""
          aria-hidden="true"
          width={1600}
          height={1066}
          className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-center opacity-35 grayscale contrast-125"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-ink/75 via-ink/60 to-ink/95"
        />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/images/logo-civilion.jpg"
              alt="Logo CIVILION 1949"
              width={40}
              height={40}
              className="h-10 w-10 rounded-full object-contain"
            />
            <span className="text-sm font-semibold tracking-tight text-ivory">CIVILION 1949</span>
          </div>

          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-ivory/25 px-3 text-xs font-medium text-ivory transition-colors hover:border-ivory/60 hover:bg-ivory/10 lg:hidden"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>Katalog</span>
          </Link>
        </div>

        <div className="hidden max-w-[400px] lg:block">
          <p className="m-0 font-display text-5xl font-normal uppercase leading-[0.92] tracking-[-0.02em] text-ivory">
            CIVILION <span className="text-outline-ivory">1949</span>
          </p>
          <p className="mt-4 text-sm leading-relaxed text-ivory/80">
            Pengelolaan koleksi chant, lirik, berkas audio tribun, dan konten halaman publik Teknik
            Sipil dan Lingkungan UGM.
          </p>
        </div>

        <div className="hidden lg:block">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-ivory/85 transition-colors hover:text-ivory"
          >
            <ArrowLeftIcon />
            <span>Kembali ke katalog publik</span>
          </Link>
        </div>
      </aside>

      <section className="flex items-center justify-center bg-admin-bg px-6 py-12 sm:px-10">
        <div className="w-full max-w-[390px]">
          <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em] text-admin-ink">
            Masuk ke Admin
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-light">
            Masukkan email dan password admin untuk mengelola daftar chant dan konten situs.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 grid gap-5">
            <div className="grid gap-1.5">
              <label htmlFor="admin-email" className="text-[13px] font-medium text-admin-ink">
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
                className="h-11 w-full rounded-lg border border-line-light bg-white px-3.5 text-sm text-admin-ink placeholder:text-muted-light/65 transition-colors focus:border-crimson-dark focus:outline-none"
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="admin-password" className="text-[13px] font-medium text-admin-ink">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-line-light bg-white pl-3.5 pr-11 text-sm text-admin-ink transition-colors focus:border-crimson-dark focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-0.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-md text-muted-light transition-colors hover:text-admin-ink"
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] text-[#991b1b]"
              >
                <AlertIcon className="mt-0.5" />
                <span>{error}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 h-11 w-full rounded-lg bg-admin-ink px-4 text-sm font-medium text-white transition-colors hover:bg-crimson-dark disabled:opacity-60"
            >
              {submitting ? "Memeriksa akun..." : "Masuk"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
