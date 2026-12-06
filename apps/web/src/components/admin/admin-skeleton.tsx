export function AdminWorkspaceSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="grid min-h-dvh grid-cols-1 lg:grid-cols-[248px_1fr]">
      <span role="status" className="sr-only">
        {label}
      </span>

      <aside className="hidden border-r border-line-light bg-admin-rail p-5 lg:flex lg:flex-col lg:justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="skeleton-light h-9 w-9 rounded-full" />
            <div className="skeleton-light h-4 w-28 rounded" />
          </div>
          <div className="space-y-2">
            <div className="skeleton-light h-10 w-full rounded-lg" />
            <div className="skeleton-light h-10 w-full rounded-lg" />
            <div className="skeleton-light h-10 w-full rounded-lg" />
          </div>
        </div>
        <div className="space-y-2 border-t border-line-light pt-4">
          <div className="skeleton-light h-4 w-36 rounded" />
          <div className="skeleton-light h-9 w-full rounded-lg" />
        </div>
      </aside>

      <div className="p-5 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="skeleton-light h-7 w-40 rounded" />
            <div className="skeleton-light h-4 w-64 rounded" />
          </div>
          <div className="skeleton-light h-10 w-32 rounded-lg" />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(320px,0.95fr)_minmax(380px,1.05fr)]">
          <div className="space-y-2.5 rounded-xl border border-line-light bg-white p-4">
            <div className="skeleton-light h-10 w-full rounded-lg" />
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between border-t border-line-light/70 py-3"
              >
                <div className="space-y-1.5">
                  <div className="skeleton-light h-4 w-48 rounded" />
                  <div className="skeleton-light h-3 w-28 rounded" />
                </div>
                <div className="skeleton-light h-6 w-14 rounded-md" />
              </div>
            ))}
          </div>

          <div className="space-y-4 rounded-xl border border-line-light bg-white p-6">
            <div className="skeleton-light h-6 w-36 rounded" />
            <div className="skeleton-light h-10 w-full rounded-lg" />
            <div className="grid grid-cols-2 gap-4">
              <div className="skeleton-light h-10 w-full rounded-lg" />
              <div className="skeleton-light h-10 w-full rounded-lg" />
            </div>
            <div className="skeleton-light h-44 w-full rounded-lg" />
            <div className="skeleton-light h-10 w-36 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
