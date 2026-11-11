export default function ChatLoading() {
  return (
    <div className="h-screen bg-gray-50 flex flex-col animate-pulse">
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

      {/* Dual Pane Skeleton */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex overflow-hidden">
        {/* Sidebar Skeleton */}
        <div className="w-72 border-r border-gray-200 bg-white p-4 space-y-4 hidden md:block">
          <div className="h-5 w-32 rounded bg-gray-200" />
          <div className="space-y-2 pt-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-8 rounded-xl bg-gray-100" />
            ))}
          </div>
        </div>

        {/* Chat Feed Skeleton */}
        <div className="flex-1 flex flex-col bg-white">
          <div className="h-14 border-b border-gray-200 p-4 flex items-center justify-between">
            <div className="h-5 w-44 rounded bg-gray-200" />
            <div className="h-4 w-20 rounded bg-gray-100" />
          </div>

          <div className="flex-1 p-6 space-y-4">
            <div className="flex items-start gap-2.5">
              <div className="h-7 w-7 rounded-full bg-gray-200" />
              <div className="h-14 w-64 rounded-2xl bg-gray-100" />
            </div>

            <div className="flex justify-end">
              <div className="h-10 w-48 rounded-2xl bg-indigo-100" />
            </div>

            <div className="flex items-start gap-2.5">
              <div className="h-7 w-7 rounded-full bg-gray-200" />
              <div className="h-12 w-56 rounded-2xl bg-gray-100" />
            </div>
          </div>

          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="h-10 rounded-xl bg-gray-200" />
          </div>
        </div>
      </div>
    </div>
  );
}

