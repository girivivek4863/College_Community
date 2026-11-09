import { auth, currentUser } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import Link from "next/link";

export const metadata = {
  title: "Student Dashboard — College Community",
  description: "Your personalized college campus dashboard.",
};

export default async function StudentDashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  await dbConnect();
  const student = await Student.findOne({ clerkId: userId }).lean();

  // Force redirect to onboarding if student has not completed profile
  if (!student || !student.isOnboarded) {
    redirect("/onboarding");
  }

  const user = await currentUser();
  const displayName = student.name || user?.firstName || "Student";

  return (
    <div className="min-h-screen bg-gray-50/60">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/20">
              CC
            </div>
            <div>
              <span className="font-bold text-gray-900 tracking-tight text-base">
                College<span className="text-indigo-600">Community</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium border border-indigo-100">
                Student Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-sm font-semibold text-gray-800">{displayName}</span>
              <span className="text-xs text-gray-500 font-mono">{student.rollNumber}</span>
            </div>
            <UserButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Banner & Student Identity Card */}
        <div className="rounded-2xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-blue-700 p-6 sm:p-8 text-white shadow-xl shadow-indigo-700/10 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 opacity-10 pointer-events-none">
            <svg width="400" height="400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z" />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-indigo-100 mb-3">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Profile Linked & Active
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Welcome back, {displayName}!
              </h1>
              <p className="mt-1 text-sm sm:text-base text-indigo-100/90 max-w-xl">
                Here is your academic overview and community activity for this semester.
              </p>
            </div>

            {/* Quick Digital ID Badge */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 sm:p-5 min-w-[280px]">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                Digital ID
              </p>
              <div className="mt-2 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-indigo-200">Roll No:</span>
                  <span className="font-mono font-bold tracking-wide">{student.rollNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-indigo-200">Branch:</span>
                  <span className="font-medium">{student.branch || "General"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-indigo-200">Term:</span>
                  <span className="font-medium">{student.yearOrSemester || "1st Year"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 text-base">Class Community</h3>
            <p className="mt-1 text-sm text-gray-500">
              Connect with classmates in {student.branch || "your department"} and discuss coursework.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 text-base">Campus Notices</h3>
            <p className="mt-1 text-sm text-gray-500">
              Official announcements, exam schedules, and holiday circulars.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 text-base">Study Resources</h3>
            <p className="mt-1 text-sm text-gray-500">
              Access notes, previous year question papers, and lab manuals for {student.yearOrSemester || "your term"}.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
