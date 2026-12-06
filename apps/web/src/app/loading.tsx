export default function Loading() {
  return (
    <main aria-busy="true" className="min-h-dvh bg-ink text-ivory">
      <span role="status" className="sr-only">
        Memuat halaman CIVILION 1949...
      </span>

      <div className="flex h-[74px] items-center justify-between border-b border-ivory/15 px-[var(--gutter)] md:h-[102px]">
        <div className="skeleton-dark h-11 w-11 rounded-full md:h-[52px] md:w-[52px]" />
        <div className="hidden gap-10 md:flex">
          <div className="skeleton-dark h-3.5 w-14 rounded-[2px]" />
          <div className="skeleton-dark h-3.5 w-16 rounded-[2px]" />
        </div>
        <div className="skeleton-dark h-8 w-16 rounded-[2px] md:hidden" />
      </div>

      <section className="flex min-h-[min(860px,92svh)] items-end px-[var(--gutter)] pb-14 pt-28">
        <div className="w-full space-y-6">
          <div className="skeleton-dark h-3.5 w-56 rounded-[2px]" />
          <div className="skeleton-dark h-20 w-[min(640px,82%)] rounded-[2px] md:h-36" />
          <div className="skeleton-dark h-20 w-[min(360px,55%)] rounded-[2px] md:h-36" />
          <div className="flex justify-end gap-8 pt-6">
            <div className="skeleton-dark h-14 w-[min(460px,75%)] rounded-[2px]" />
            <div className="skeleton-dark h-12 w-12 shrink-0 rounded-full md:h-[68px] md:w-[68px]" />
          </div>
        </div>
      </section>

      <div className="flex h-[112px] items-center justify-center border-y border-ivory/15 px-[var(--gutter)]">
        <div className="skeleton-dark h-12 w-12 rounded-full md:h-16 md:w-16" />
      </div>

      <section className="px-[var(--gutter)] py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.76fr_1.24fr]">
          <div className="space-y-4">
            <div className="skeleton-dark h-3.5 w-44 rounded-[2px]" />
            <div className="skeleton-dark h-24 w-72 rounded-[2px]" />
          </div>
          <div className="skeleton-dark mx-auto aspect-square w-full max-w-[480px] rounded-[2px] lg:ml-auto lg:mr-0" />
        </div>

        <div className="mt-16 grid grid-cols-1 gap-10 border-t border-ivory/20 pt-14 lg:grid-cols-[0.76fr_1.24fr]">
          <div className="space-y-4">
            <div className="skeleton-dark h-3.5 w-32 rounded-[2px]" />
            <div className="skeleton-dark h-28 w-52 rounded-[2px]" />
          </div>
          <div className="space-y-2.5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton-dark h-[60px] w-full rounded-[2px]" />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
