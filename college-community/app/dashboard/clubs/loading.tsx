export default function ClubsLoading() {
  return (
    <div className="min-h-screen bg-gray-50/70 animate-pulse">
      {/* Header skeleton */}
      <div className="h-16 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gray-200" />
            <div className="h-5 w-40 rounded bg-gray-200" />
          </div>
          <div className="h-8 w-8 rounded-full bg-gray-200" />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Title bar */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-200">
          <div className="space-y-2">
            <div className="h-8 w-64 rounded-xl bg-gray-200" />
            <div className="h-4 w-96 rounded bg-gray-100" />
          </div>
          <div className="h-10 w-36 rounded-xl bg-gray-200" />
        </div>

        {/* Filter controls skeleton */}
        <div className="h-20 rounded-2xl border border-gray-200 bg-white p-5" />

        {/* 6 Grid Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-2xl border border-gray-200 bg-white overflow-hidden space-y-4 pb-4">
              <div className="h-44 sm:h-48 w-full bg-gray-200" />
              <div className="p-5 space-y-3">
                <div className="flex justify-between">
                  <div className="h-4 w-28 rounded bg-gray-200" />
                  <div className="h-4 w-16 rounded bg-gray-200" />
                </div>
                <div className="h-5 w-3/4 rounded bg-gray-200" />
                <div className="h-4 w-full rounded bg-gray-100" />
                <div className="h-4 w-5/6 rounded bg-gray-100" />
                <div className="h-10 w-full rounded-xl bg-gray-200 pt-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

