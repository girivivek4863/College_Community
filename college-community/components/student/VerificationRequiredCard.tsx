import Link from "next/link";

interface VerificationRequiredCardProps {
  moduleName?: string;
}

export default function VerificationRequiredCard({
  moduleName,
}: VerificationRequiredCardProps) {
  return (
    <div className="mx-auto max-w-2xl py-10 sm:py-14 px-4">
      <div className="rounded-3xl border border-gray-200 bg-white p-8 sm:p-10 shadow-sm text-center space-y-6">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-[#c01026] shadow-xs">
          <svg
            className="h-8 w-8"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.8}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
            />
          </svg>
        </div>

        <div className="space-y-2.5">
          {moduleName && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
              {moduleName} · Verification Pending
            </span>
          )}

          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
            Account Verification Required
          </h1>

          <p className="text-sm text-gray-600 leading-relaxed max-w-xl mx-auto">
            Lost &amp; Found, Campus Clubs, and Community Chat are exclusively available to verified GEHU students. Please upload both sides (Front &amp; Back) of your University ID Card in your profile and wait for admin approval.
          </p>
        </div>

        <div className="rounded-2xl bg-gray-50 border border-gray-200/80 px-5 py-4 text-xs text-gray-600 max-w-md mx-auto">
          <p className="font-semibold text-gray-800 mb-1">Meanwhile, you still have full access to:</p>
          <p className="text-gray-500">
            Daily Timetable, Announcements, Academic Resources (Syllabus, Notes &amp; PYQs), and your Profile.
          </p>
        </div>

        <div>
          <Link
            href="/dashboard/profile"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c01026] hover:bg-[#a00d20] px-6 py-3 text-sm font-bold text-white shadow-md shadow-red-950/20 transition"
          >
            <span>Go to Profile &amp; Upload ID Card</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
