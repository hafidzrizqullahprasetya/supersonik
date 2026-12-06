export function AdminWorkspaceSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="mx-auto max-w-[1440px] px-5 py-8 sm:px-10 sm:py-12">
      <span role="status" className="sr-only">
        {label}
      </span>

      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-ink pb-7">
        <div className="space-y-3">
          <div className="skeleton-light h-3 w-40 rounded-[2px]" />
          <div className="skeleton-light h-14 w-72 rounded-[2px] sm:h-20 sm:w-96" />
        </div>
        <div className="flex gap-3">
          <div className="skeleton-light h-11 w-32 rounded-[2px]" />
          <div className="skeleton-light h-11 w-24 rounded-[2px]" />
        </div>
      </div>

      <div className="my-8 flex gap-6 border-b border-line-light pb-3">
        <div className="skeleton-light h-4 w-28 rounded-[2px]" />
        <div className="skeleton-light h-4 w-36 rounded-[2px]" />
        <div className="skeleton-light h-4 w-24 rounded-[2px]" />
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="space-y-3 border-t-2 border-ink pt-4">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between border-b border-line-light py-3"
            >
              <div className="space-y-2">
                <div className="skeleton-light h-5 w-48 rounded-[2px] sm:w-64" />
                <div className="skeleton-light h-3 w-28 rounded-[2px]" />
              </div>
              <div className="skeleton-light h-11 w-16 rounded-[2px]" />
            </div>
          ))}
        </div>

        <div className="space-y-4 border border-line-light bg-white/40 p-6">
          <div className="skeleton-light h-7 w-40 rounded-[2px]" />
          <div className="skeleton-light h-11 w-full rounded-[2px]" />
          <div className="grid grid-cols-2 gap-4">
            <div className="skeleton-light h-11 w-full rounded-[2px]" />
            <div className="skeleton-light h-11 w-full rounded-[2px]" />
          </div>
          <div className="skeleton-light h-44 w-full rounded-[2px]" />
          <div className="skeleton-light h-11 w-36 rounded-[2px]" />
        </div>
      </div>
    </div>
  );
}
