export default function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50/60 animate-pulse">
      {/* Header skeleton */}
      <div className="h-16 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gray-200" />
            <div className="h-5 w-40 rounded bg-gray-200" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-4 w-24 rounded bg-gray-200" />
            <div className="h-8 w-8 rounded-full bg-gray-200" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Banner Skeleton */}
        <div className="rounded-2xl bg-gray-200 h-48 sm:h-56 p-6 sm:p-8" />

        {/* 4 Stat Cards Skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-gray-200 bg-white p-5 space-y-3">
              <div className="h-9 w-9 rounded-lg bg-gray-200" />
              <div className="h-7 w-20 rounded bg-gray-200" />
              <div className="h-4 w-28 rounded bg-gray-200" />
            </div>
          ))}
        </div>

        {/* Two-Column Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column Skeleton */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
              <div className="h-6 w-48 rounded bg-gray-200" />
              <div className="h-4 w-72 rounded bg-gray-200" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-20 rounded-lg bg-gray-100" />
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
              <div className="h-6 w-40 rounded bg-gray-200" />
              <div className="h-16 rounded-lg bg-gray-100" />
            </div>
          </div>

          {/* Sidebar Column Skeleton */}
          <div className="space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
              <div className="h-6 w-36 rounded bg-gray-200" />
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gray-200" />
                    <div className="space-y-1 flex-1">
                      <div className="h-4 w-24 rounded bg-gray-200" />
                      <div className="h-3 w-16 rounded bg-gray-200" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-3">
              <div className="h-5 w-32 rounded bg-gray-200" />
              <div className="h-24 rounded-lg bg-gray-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

