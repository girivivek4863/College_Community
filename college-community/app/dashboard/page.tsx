import { connection } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getStudentDashboardData } from "@/app/actions/dashboard";
import { getStudentAnnouncements } from "@/app/actions/announcements";
import { getStudentResourceCounts } from "@/app/actions/student-resources";
import { getStudentTodayTimetable } from "@/app/actions/student-timetable";
import AnnouncementsWidget from "@/components/student/AnnouncementsWidget";
import QuickActionsWidget from "@/components/student/QuickActionsWidget";
import TodayTimetableWidget from "@/components/student/TodayTimetableWidget";

export const instant = false;

export const metadata = {
  title: "Student Dashboard — GEHU Bhimtal College Community",
  description: "Your personalized campus portal with academic overview and announcements.",
};

export default async function StudentDashboardPage() {
  await connection();
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // 1. Fetch student academic hierarchy data
  const data = await getStudentDashboardData();

  // If student hasn't completed onboarding, redirect to onboarding flow
  if (!data || !data.student.isOnboarded) {
    redirect("/onboarding");
  }

  const { student, sections } = data;

  // 2. Fetch announcements, academic resource counts, and timetable concurrently
  const [announcements, resourceCounts, timetableData] = await Promise.all([
    getStudentAnnouncements({
      departmentId: student.departmentId,
      courseId: student.courseId,
      semesterId: student.semesterId,
      sectionId: student.sectionId,
      cohort: student.branch,
    }),
    getStudentResourceCounts({
      departmentId: student.departmentId,
      courseId: student.courseId,
      semesterId: student.semesterId,
      sectionId: student.sectionId,
      branch: student.branch,
      semester: student.yearOrSemester,
    }),
    getStudentTodayTimetable({
      sectionId: student.sectionId,
      departmentId: student.departmentId,
      cohortKey: student.cohortKey,
      branch: student.branch,
      yearOrSemester: student.yearOrSemester,
      sectionName: student.sectionName || sections[0]?.name,
    }),
  ]);

  const user = await currentUser();
  const displayName = student.name || user?.firstName || "Student";
  // Prioritize custom MongoDB avatar over Clerk's default imageUrl
  const displayAvatar = student.avatar || user?.imageUrl || "";
  const displayRoll = (student as { universityRollNo?: string }).universityRollNo || student.rollNumber || "Not Assigned";
  const initials = displayName
    .split(" ")
    .map((n: string) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "S";

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* ── Blocked Account Alert Banner ── */}
        {student.verificationStatus === "blocked" && (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-red-900 shadow-sm flex items-start gap-3"
          >
            <svg className="w-5 h-5 text-red-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
            <div>
              <p className="text-sm font-bold text-red-900">Account Blocked</p>
              <p className="text-xs text-red-800 mt-0.5">
                Your account has been blocked by the administrator. Please contact college administration.
              </p>
            </div>
          </div>
        )}

        {/* ── 1. Student Identity Card (Glassmorphism & Filtered Content) ── */}
        <section>
          <div className="rounded-3xl bg-black/85 backdrop-blur-xl border border-neutral-800 p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden">
            {/* Subtle University Red Ambient Glow */}
            <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#c01026]/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-white/[0.03] rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                {/* Circular Student Profile Picture */}
                <div className="relative shrink-0">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt={displayName}
                      className="h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover ring-4 ring-neutral-800 shadow-xl border border-white/10"
                    />
                  ) : (
                    <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-gradient-to-tr from-neutral-900 via-neutral-800 to-[#c01026] text-white font-extrabold text-2xl sm:text-3xl flex items-center justify-center ring-4 ring-neutral-800 shadow-xl border border-white/10">
                      {initials}
                    </div>
                  )}
                </div>

                {/* Identity Info */}
                <div className="space-y-2">
                  {/* Verification Status Pill */}
                  <div className="flex items-center gap-2">
                    {student.verificationStatus === "verified" ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 shadow-xs">
                        <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                        <span>Verified</span>
                      </span>
                    ) : student.verificationStatus === "blocked" ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-950/90 text-red-300 border border-red-500/50 shadow-xs">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                        <span>Blocked</span>
                        <span className="text-red-300/80 font-normal">· Contact Administration</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-800/90 text-amber-300 border border-amber-400/30 shadow-xs">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                        <span>Unverified</span>
                        <span className="text-neutral-400 font-normal">· Pending Admin Review</span>
                        <svg className="w-3.5 h-3.5 text-amber-400/90 ml-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                        </svg>
                      </span>
                    )}
                  </div>

                  {/* Prominent Full Name Heading */}
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
                    {displayName}
                  </h1>

                  {/* Filtered Critical Details: University Roll No, Department & Branch, Current Semester */}
                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                    {/* University Roll No */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900/90 border border-neutral-800 text-xs">
                      <span className="text-neutral-400 font-medium">Roll No:</span>
                      <span className="font-mono font-bold text-white tracking-wider">{displayRoll}</span>
                    </div>

                    {/* Department & Branch */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900/90 border border-neutral-800 text-xs">
                      <span className="text-neutral-400 font-medium">Branch:</span>
                      <span className="font-semibold text-white truncate max-w-[200px] sm:max-w-xs" title={student.branch}>
                        {student.branch}
                      </span>
                    </div>

                    {/* Current Semester */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900/90 border border-neutral-800 text-xs">
                      <span className="text-neutral-400 font-medium">Semester:</span>
                      <span className="font-semibold text-[#c01026] bg-[#c01026]/10 px-2 py-0.5 rounded border border-[#c01026]/20">
                        {student.yearOrSemester}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* View Full Profile Action */}
              <div className="flex items-center md:items-end flex-col gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-neutral-800 shrink-0">
                <Link
                  href="/dashboard/profile"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#c01026] hover:bg-[#a00d20] text-white text-xs font-bold shadow-md shadow-red-950/40 transition-all duration-150 self-start md:self-auto"
                >
                  <span>View Full Profile</span>
                  <span>&rarr;</span>
                </Link>
                <span className="text-[11px] text-neutral-500 font-mono">GEHU Bhimtal Campus</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. Bento Grid: Daily Class Planner + Important Announcements ── */}
        <section className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          {/* Daily Class Planner — wider on desktop (3/5 columns) */}
          <div className="xl:col-span-3">
            <TodayTimetableWidget
              initialData={timetableData}
              sectionId={student.sectionId}
              departmentId={student.departmentId}
              cohortKey={student.cohortKey}
              branch={student.branch}
              yearOrSemester={student.yearOrSemester}
              sectionName={student.sectionName || sections[0]?.name}
            />
          </div>

          {/* Important Announcements — narrower on desktop (2/5 columns) */}
          <div className="xl:col-span-2">
            <AnnouncementsWidget
              announcements={announcements}
              cohortName={student.branch}
            />
          </div>
        </section>

        {/* ── 3. Academic Resources Hub (Full-width) ── */}
        <section>
          <QuickActionsWidget
            counts={resourceCounts}
            cohortName={student.branch}
          />
        </section>

      </main>
  );
}
