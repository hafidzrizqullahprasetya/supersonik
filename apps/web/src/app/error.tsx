"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-6 text-ivory">
      <div className="max-w-md border border-ivory/25 bg-surface p-8">
        <p className="m-0 text-xs font-bold uppercase tracking-[0.16em] text-crimson-display">
          CIVILION 1949
        </p>
        <h1 className="mt-3 font-display text-4xl uppercase leading-none text-ivory">
          Halaman gagal dimuat
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-dark">
          Terjadi gangguan saat memuat konten. Tekan tombol di bawah untuk mencoba kembali.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex min-h-[44px] items-center bg-crimson px-5 text-xs font-bold uppercase tracking-[0.1em] text-ivory hover:bg-crimson-dark"
        >
          Coba lagi
        </button>
      </div>
    </main>
  );
}
