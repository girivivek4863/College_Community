export default function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50/70 animate-pulse">
      {/* Header skeleton */}
      <div className="h-16 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gray-200" />
            <div className="h-5 w-44 rounded bg-gray-200" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-4 w-28 rounded bg-gray-200" />
            <div className="h-8 w-8 rounded-full bg-gray-200" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Banner Carousel Skeleton */}
        <div className="rounded-2xl bg-gray-200 h-48 sm:h-64 md:h-72 w-full" />

        {/* Digital Identity Card Skeleton */}
        <div className="rounded-2xl bg-gray-200 h-44 sm:h-52 p-6 sm:p-8" />

        {/* 4 Stat Cards Skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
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
          <div className="lg:col-span-2 space-y-8">
            {/* Timetable Planner Skeleton */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gray-200" />
                  <div className="space-y-1">
                    <div className="h-5 w-40 rounded bg-gray-200" />
                    <div className="h-3 w-28 rounded bg-gray-100" />
                  </div>
                </div>
                <div className="h-6 w-24 rounded-full bg-gray-200" />
              </div>
              <div className="flex gap-2 pb-2">
                {[1, 2, 3, 4, 5, 6].map((d) => (
                  <div key={d} className="h-7 w-12 rounded-xl bg-gray-200" />
                ))}
              </div>
              <div className="space-y-3 pt-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-20 rounded-2xl bg-gray-100 p-4" />
                ))}
              </div>
            </div>

            {/* Announcements Widget Skeleton */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="h-6 w-48 rounded bg-gray-200" />
                <div className="h-5 w-20 rounded bg-gray-200" />
              </div>
              <div className="space-y-4 pt-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="space-y-2">
                    <div className="flex gap-2">
                      <div className="h-5 w-20 rounded-full bg-gray-200" />
                      <div className="h-4 w-24 rounded bg-gray-200" />
                    </div>
                    <div className="h-5 w-3/4 rounded bg-gray-200" />
                    <div className="h-4 w-full rounded bg-gray-100" />
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions 2x2 Grid Skeleton */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between pb-2">
                <div className="h-6 w-52 rounded bg-gray-200" />
                <div className="h-4 w-24 rounded bg-gray-200" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 rounded-2xl bg-gray-100 p-4" />
                ))}
              </div>
            </div>

            {/* Curriculum Skeleton */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
              <div className="h-6 w-48 rounded bg-gray-200" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-24 rounded-lg bg-gray-100" />
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar Column Skeleton */}
          <div className="space-y-8">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
              <div className="h-6 w-36 rounded bg-gray-200" />
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-gray-200" />
                    <div className="space-y-1 flex-1">
                      <div className="h-4 w-24 rounded bg-gray-200" />
                      <div className="h-3 w-16 rounded bg-gray-200" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-3">
              <div className="h-5 w-32 rounded bg-gray-200" />
              <div className="h-20 rounded-lg bg-gray-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
