import { auth, currentUser } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getStudentDashboardData } from "@/app/actions/dashboard";

export const metadata = {
  title: "Student Dashboard — College Community",
  description: "Your personalized college campus and academic overview.",
};

export default async function StudentDashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // Fetch aggregated data via Server Action
  const data = await getStudentDashboardData();

  // If student hasn't completed onboarding, redirect to onboarding flow
  if (!data || !data.student.isOnboarded) {
    redirect("/onboarding");
  }

  const { student, department, courses, currentSemesterNumber, sections, classmates } = data;
  const user = await currentUser();
  const displayName = student.name || user?.firstName || "Student";

  return (
    <div className="min-h-screen bg-gray-50/70 text-gray-900">
      {/* ── Top Navigation Bar ── */}
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/20">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21" />
              </svg>
            </div>
            <div>
              <span className="font-bold text-gray-900 tracking-tight text-base sm:text-lg">
                College<span className="text-indigo-600">Community</span>
              </span>
              <span className="hidden sm:inline-block ml-2.5 text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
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

      {/* ── Main Container ── */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* ── Welcome Banner & Student Digital Identity Badge ── */}
        <div className="rounded-2xl bg-gradient-to-r from-indigo-800 via-indigo-700 to-blue-700 p-6 sm:p-8 text-white shadow-xl shadow-indigo-800/15 relative overflow-hidden">
          {/* Subtle background decoration */}
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 opacity-10 pointer-events-none">
            <svg width="400" height="400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z" />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-indigo-100 mb-3 border border-white/10">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Academic Profile Verified
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Welcome back, {displayName}!
              </h1>
              <p className="mt-2 text-sm sm:text-base text-indigo-100/90 leading-relaxed">
                Here is your academic overview matched with college records for{" "}
                <span className="font-semibold text-white">{student.branch}</span>,{" "}
                <span className="font-semibold text-white">{student.yearOrSemester}</span>.
              </p>
            </div>

            {/* Digital ID Badge */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-5 min-w-[280px] sm:min-w-[320px] shadow-inner">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                  Student Identity Card
                </span>
                <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 px-1.5 py-0.5 rounded">
                  ACTIVE
                </span>
              </div>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-indigo-200 text-xs">Roll Number</span>
                  <span className="font-mono font-bold tracking-wider text-white">{student.rollNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-indigo-200 text-xs">Department</span>
                  <span className="font-medium text-white truncate max-w-[180px] text-right" title={student.branch}>
                    {student.branch}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-indigo-200 text-xs">Term / Cohort</span>
                  <span className="font-medium text-white">{student.yearOrSemester}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Aggregated Academic KPI Stats Grid (4 Cards) ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Card 1: Department Info */}
          <div className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-sm hover:shadow-md transition">
            <div className="inline-flex rounded-lg p-2.5 bg-indigo-50 text-indigo-600 mb-3">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
              </svg>
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Department</p>
            <p className="mt-1 text-lg font-bold text-gray-900 truncate" title={department?.name || student.branch}>
              {department ? department.name : student.branch}
            </p>
            <p className="mt-1 text-xs text-emerald-600 font-medium">
              {department ? "Linked to College Schema" : "Registered Branch"}
            </p>
          </div>

          {/* Card 2: Curriculum Courses */}
          <div className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-sm hover:shadow-md transition">
            <div className="inline-flex rounded-lg p-2.5 bg-blue-50 text-blue-600 mb-3">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
              </svg>
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Branch Courses</p>
            <p className="mt-1 text-lg font-bold text-gray-900">
              {courses.length} {courses.length === 1 ? "Program" : "Programs"}
            </p>
            <p className="mt-1 text-xs text-gray-500">Available under Department</p>
          </div>

          {/* Card 3: Semester & Sections */}
          <div className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-sm hover:shadow-md transition">
            <div className="inline-flex rounded-lg p-2.5 bg-violet-50 text-violet-600 mb-3">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z" />
              </svg>
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Semester Term</p>
            <p className="mt-1 text-lg font-bold text-gray-900">
              Semester {currentSemesterNumber}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {sections.length} {sections.length === 1 ? "Section" : "Sections"} Active
            </p>
          </div>

          {/* Card 4: Cohort Community */}
          <div className="rounded-xl border border-gray-200/90 bg-white p-5 shadow-sm hover:shadow-md transition">
            <div className="inline-flex rounded-lg p-2.5 bg-emerald-50 text-emerald-600 mb-3">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
              </svg>
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Batch Cohort</p>
            <p className="mt-1 text-lg font-bold text-gray-900">
              {classmates.totalCount} {classmates.totalCount === 1 ? "Student" : "Students"}
            </p>
            <p className="mt-1 text-xs text-gray-500">Enrolled in this cohort</p>
          </div>
        </div>

        {/* ── Two-Column Main Layout ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── Left / Center Column (2 cols) ── */}
          <div className="lg:col-span-2 space-y-8">
            {/* Section 1: Department Courses */}
            <div className="rounded-2xl border border-gray-200/90 bg-white p-6 sm:p-7 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Academic Curriculum & Programs</h2>
                  <p className="text-sm text-gray-500">
                    Courses offered under {department ? department.name : student.branch}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                  {courses.length} Active
                </span>
              </div>

              {courses.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 hover:border-indigo-200 hover:bg-indigo-50/30 transition group"
                    >
                      <div className="flex items-start justify-between">
                        <span className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs group-hover:bg-indigo-600 group-hover:text-white transition">
                          {course.name.substring(0, 2).toUpperCase()}
                        </span>
                        <span className="text-[11px] font-medium text-gray-400 font-mono">
                          ID: {course.id.slice(-6)}
                        </span>
                      </div>
                      <h3 className="mt-3 font-semibold text-gray-900 text-sm group-hover:text-indigo-600 transition">
                        {course.name}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Semester {currentSemesterNumber} curriculum syllabus active
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center bg-gray-50/50">
                  <svg className="mx-auto h-8 w-8 text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                  </svg>
                  <p className="text-sm font-semibold text-gray-700">No official courses listed yet</p>
                  <p className="mt-1 text-xs text-gray-500 max-w-sm mx-auto">
                    The department administration is in the process of mapping courses for {student.branch}.
                  </p>
                </div>
              )}
            </div>

            {/* Section 2: Active Sections for Current Semester */}
            <div className="rounded-2xl border border-gray-200/90 bg-white p-6 sm:p-7 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Current Semester Classes & Sections</h2>
                  <p className="text-sm text-gray-500">
                    Allocated classroom groups for Semester {currentSemesterNumber}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-100">
                  Term {currentSemesterNumber}
                </span>
              </div>

              {sections.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {sections.map((sec) => (
                    <div
                      key={sec.id}
                      className="rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm flex items-center gap-3 hover:border-violet-300 transition"
                    >
                      <div className="h-10 w-10 rounded-xl bg-violet-100 text-violet-700 font-extrabold flex items-center justify-center text-sm shrink-0">
                        {sec.name}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-gray-900 text-sm">Section {sec.name}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {sec.courseName || `Semester ${currentSemesterNumber}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center bg-gray-50/50">
                  <p className="text-sm font-medium text-gray-700">
                    Sections for Semester {currentSemesterNumber} are being scheduled
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Your section batch allocation will appear here once finalized by the registrar.
                  </p>
                </div>
              )}
            </div>

            {/* Section 3: Campus Discussion & Quick Resources */}
            <div className="rounded-2xl border border-gray-200/90 bg-white p-6 sm:p-7 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900 mb-1">Campus Hub Quick Access</h2>
              <p className="text-sm text-gray-500 mb-5">Direct tools for your class cohort</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-white hover:border-indigo-200 hover:shadow-sm transition cursor-pointer">
                  <div className="h-9 w-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center mb-3">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                    </svg>
                  </div>
                  <h3 className="font-semibold text-gray-900 text-sm">Class Community</h3>
                  <p className="text-xs text-gray-500 mt-1">Discuss notes and assignments with peers</p>
                </div>

                <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-white hover:border-blue-200 hover:shadow-sm transition cursor-pointer">
                  <div className="h-9 w-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                  </div>
                  <h3 className="font-semibold text-gray-900 text-sm">Study Materials</h3>
                  <p className="text-xs text-gray-500 mt-1">Lab files, pyqs, and faculty references</p>
                </div>

                <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-white hover:border-emerald-200 hover:shadow-sm transition cursor-pointer">
                  <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                    </svg>
                  </div>
                  <h3 className="font-semibold text-gray-900 text-sm">Notice Board</h3>
                  <p className="text-xs text-gray-500 mt-1">Exam circulars and event calendar</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── Right Column: Peers & Classmate Community ── */}
          <div className="space-y-8">
            {/* Classmate Cohort Card */}
            <div className="rounded-2xl border border-gray-200/90 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Your Cohort Classmates</h3>
                  <p className="text-xs text-gray-500">{student.branch}</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                  {classmates.totalCount} Enrolled
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {classmates.recent.length > 0 ? (
                  classmates.recent.map((peer) => (
                    <div
                      key={peer.id}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition border border-transparent hover:border-gray-100"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {peer.avatar ? (
                          <img
                            src={peer.avatar}
                            alt={peer.name}
                            className="h-9 w-9 rounded-full object-cover shrink-0 border border-gray-200"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs shrink-0">
                            {peer.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{peer.name}</p>
                          <p className="text-xs text-gray-500 font-mono">{peer.rollNumber || "Student"}</p>
                        </div>
                      </div>
                      <span className="text-[11px] text-gray-400 font-medium">Batchmate</span>
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-xs text-gray-500">
                    <p className="font-semibold text-gray-700 text-sm">You are the pioneer!</p>
                    <p className="mt-1">
                      As fellow students from {student.branch} complete onboarding, they will appear in your peer circle.
                    </p>
                  </div>
                )}
              </div>

              {classmates.totalCount > 6 && (
                <div className="mt-4 pt-3 border-t border-gray-100 text-center">
                  <span className="text-xs font-semibold text-indigo-600">
                    +{classmates.totalCount - 6} more students in your batch
                  </span>
                </div>
              )}
            </div>

            {/* Academic Support Card */}
            <div className="rounded-2xl border border-gray-200/90 bg-gradient-to-br from-indigo-50/50 to-white p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                  i
                </div>
                <h3 className="font-bold text-gray-900 text-sm">Need Help with Classes?</h3>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                If your branch or semester was misconfigured during initial onboarding, you can contact the department coordinator or update your academic profile.
              </p>
              <div className="mt-4">
                <Link
                  href="/onboarding"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline inline-flex items-center gap-1"
                >
                  Edit Profile Details &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
