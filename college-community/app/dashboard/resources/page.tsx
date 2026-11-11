import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import StudentProfileDropdown from "@/components/student/StudentProfileDropdown";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import { getStudentResources } from "@/app/actions/student-resources";
import { ResourceType } from "@/models/Resource";

export const metadata = {
  title: "Academic Resources — Student Hub",
  description: "Browse syllabus, academic calendar, lecture notes, and past year question papers.",
};

interface ResourcesPageProps {
  searchParams: Promise<{ type?: string }>;
}

export default async function StudentResourcesPage({ searchParams }: ResourcesPageProps) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  await dbConnect();
  const student = await Student.findOne({ clerkId: userId }).lean();

  if (!student || !student.isOnboarded) {
    redirect("/onboarding");
  }

  const { type: rawType } = await searchParams;
  const selectedType = rawType?.trim() || "All";

  // Fetch resources matching student's branch and semester
  const resources = await getStudentResources({
    type: selectedType === "All" ? undefined : selectedType,
    branch: student.branch,
    semester: student.yearOrSemester,
  });

  const categories = [
    { label: "All Files", value: "All" },
    { label: "Syllabus", value: "Syllabus" },
    { label: "Academic Calendar", value: "Academic Calendar" },
    { label: "Notes & Material", value: "Notes" },
    { label: "PYQs (Past Papers)", value: "PYQ" },
  ];

  const getTypeBadge = (type: ResourceType) => {
    switch (type) {
      case "Syllabus":
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">Syllabus</span>;
      case "Academic Calendar":
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">Calendar</span>;
      case "Notes":
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">Lecture Notes</span>;
      case "PYQ":
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">PYQ</span>;
    }
  };

  const getEmptyMessage = (type: string) => {
    switch (type) {
      case "PYQ":
        return "No Past Year Questions (PYQs) uploaded yet for your semester. Exam papers will be archived here prior to midterms.";
      case "Syllabus":
        return "No official Syllabus files uploaded yet for your branch. The department coordinator will upload the course outline soon.";
      case "Academic Calendar":
        return "No Academic Calendar published yet. The registrar's office schedule will appear here.";
      case "Notes":
        return "No Lecture Notes uploaded yet for your branch. Faculty slide decks and study material will be posted here.";
      default:
        return "No academic resources uploaded yet matching your branch and semester cohort.";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/70 text-gray-900 pb-12">
      {/* ── Top Header ── */}
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-indigo-600 transition bg-gray-100 hover:bg-indigo-50 px-3 py-1.5 rounded-lg border border-gray-200"
            >
              <span>&larr;</span>
              <span>Back to Dashboard</span>
            </Link>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-gray-800 hidden sm:inline">{student.name}</span>
            <span className="font-mono bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100 hidden sm:inline">
              {student.rollNumber}
            </span>
            <StudentProfileDropdown
              name={student.name}
              email={student.email}
              avatar={student.avatar}
              rollNumber={student.rollNumber}
            />
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Banner Section */}
        <div className="rounded-2xl border border-gray-200/80 bg-white p-6 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 mb-2">
                <span>📁</span> Academic Repository
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                Course Materials & Study Hub
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-gray-500">
                Filtered for <span className="font-semibold text-gray-700">{student.branch}</span>,{" "}
                <span className="font-semibold text-gray-700">{student.yearOrSemester}</span>, and university-wide circulars.
              </p>
            </div>
            <div className="text-right self-start sm:self-auto">
              <span className="text-sm font-bold text-gray-900">{resources.length}</span>
              <span className="text-xs text-gray-500 ml-1">Documents Available</span>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pt-6 border-t border-gray-100 mt-6 no-scrollbar">
            {categories.map((cat) => {
              const isActive =
                selectedType.toLowerCase() === cat.value.toLowerCase() ||
                (selectedType === "" && cat.value === "All");

              return (
                <Link
                  key={cat.value}
                  href={cat.value === "All" ? "/dashboard/resources" : `/dashboard/resources?type=${encodeURIComponent(cat.value)}`}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/20"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200/80 hover:text-gray-900"
                  }`}
                >
                  {cat.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Resources Cards Grid */}
        {resources.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {resources.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {getTypeBadge(item.resourceType)}
                    <span className="text-[11px] font-mono text-gray-400">
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>

                  <h3 className="font-bold text-gray-900 text-sm sm:text-base group-hover:text-indigo-600 transition line-clamp-2">
                    {item.title}
                  </h3>

                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                      Audience: {item.targetCohort}
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                  <a
                    href={item.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                    </svg>
                    <span>Open File</span>
                  </a>

                  <a
                    href={item.fileUrl}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-medium transition"
                    title="Direct Download"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-sm max-w-lg mx-auto">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>
            <h3 className="font-bold text-gray-900 text-base">No Documents Found</h3>
            <p className="mt-1 text-xs text-gray-500 leading-relaxed">
              {getEmptyMessage(selectedType)}
            </p>
            <div className="mt-5">
              <Link
                href="/dashboard/resources"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                <span>View all available categories</span>
                <span>&rarr;</span>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

