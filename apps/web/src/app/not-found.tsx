import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-6 text-ivory">
      <div className="w-full max-w-md border border-ivory/25 bg-surface p-8">
        <p className="m-0 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-dark">
          <span aria-hidden="true" className="inline-block h-[3px] w-[31px] bg-crimson" />
          <span>404</span>
        </p>
        <h1 className="mt-4 font-display text-5xl font-normal uppercase leading-[0.9] text-ivory">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-dark">
          Tautan yang Anda buka tidak tersedia. Kembali ke katalog utama CIVILION 1949.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[44px] items-center bg-crimson px-5 text-xs font-bold uppercase tracking-[0.1em] text-ivory hover:bg-crimson-dark"
        >
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
