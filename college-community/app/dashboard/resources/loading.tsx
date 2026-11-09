export default function ResourcesLoading() {
  return (
    <div className="min-h-screen bg-gray-50/70 p-4 sm:p-6 lg:p-8 animate-pulse">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header skeleton */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-200">
          <div className="space-y-2">
            <div className="h-4 w-32 rounded bg-gray-200" />
            <div className="h-8 w-64 rounded bg-gray-200" />
            <div className="h-4 w-80 rounded bg-gray-200" />
          </div>
        </div>

        {/* Tab pills skeleton */}
        <div className="flex gap-2 pb-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-9 w-28 rounded-xl bg-gray-200" />
          ))}
        </div>

        {/* Resource Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-6 w-24 rounded-full bg-gray-200" />
                <div className="h-4 w-16 rounded bg-gray-200" />
              </div>
              <div className="h-6 w-3/4 rounded bg-gray-200" />
              <div className="h-4 w-1/2 rounded bg-gray-100" />
              <div className="pt-2 border-t border-gray-100 flex justify-between">
                <div className="h-8 w-24 rounded bg-gray-200" />
                <div className="h-8 w-24 rounded bg-gray-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

