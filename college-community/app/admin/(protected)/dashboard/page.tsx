import { connection } from "next/server";
import Link from "next/link";
import { dbConnect } from "@/lib/db/connect";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";

export const instant = false;

export const metadata = { title: "Dashboard — College Admin" };

/**
 * Revalidate DB counts every 60 s via ISR so the page stays fresh without
 * hitting MongoDB on every single request.
 */


// ─── Stat card sub-component ──────────────────────────────────────────────────

function StatCard({
  label,
  value,
  iconPath,
  colorClass,
  bgClass,
}: {
  label: string;
  value: number;
  iconPath: string;
  colorClass: string;
  bgClass: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:shadow-md">
      {/* Icon badge */}
      <div className={`inline-flex rounded-lg p-2.5 ${bgClass}`}>
        <svg
          className={`h-6 w-6 ${colorClass}`}
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.6}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d={iconPath} />
        </svg>
      </div>
      {/* Count + label */}
      <div className="mt-4">
        <p className="text-3xl font-bold tracking-tight text-gray-900">{value}</p>
        <p className="mt-0.5 text-sm font-medium text-gray-500">{label}</p>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminDashboardPage() {
  await connection();
  await dbConnect();

  // Fetch all counts in parallel — no sequential waterfall
  const [deptCount, courseCount, semesterCount, sectionCount] = await Promise.all([
    Department.countDocuments(),
    Course.countDocuments(),
    Semester.countDocuments(),
    Section.countDocuments(),
  ]);

  const stats = [
    {
      label: "Departments",
      value: deptCount,
      colorClass: "text-indigo-700",
      bgClass: "bg-indigo-50",
      // Heroicons: building-office-2
      iconPath:
        "M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z",
    },
    {
      label: "Courses",
      value: courseCount,
      colorClass: "text-blue-700",
      bgClass: "bg-blue-50",
      // Heroicons: book-open
      iconPath:
        "M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25",
    },
    {
      label: "Semesters",
      value: semesterCount,
      colorClass: "text-violet-700",
      bgClass: "bg-violet-50",
      // Heroicons: calendar-days
      iconPath:
        "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z",
    },
    {
      label: "Sections",
      value: sectionCount,
      colorClass: "text-emerald-700",
      bgClass: "bg-emerald-50",
      // Heroicons: user-group
      iconPath:
        "M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z",
    },
  ];

  return (
    <div className="space-y-8">

      {/* ── Page heading + Manage CTA ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Real-time overview of your college structure
          </p>
        </div>
        <Link
          href="/admin/academic"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition"
        >
          <span>Manage Academic Structure</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </Link>
      </div>

      {/* ── Live stat cards ── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* ── Hierarchy diagram ── */}
      <div className="rounded-xl border border-gray-200 bg-white px-6 py-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
          Structure Hierarchy
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {[
            { label: "Department", color: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
            { label: "Course",     color: "bg-blue-50 text-blue-700 ring-blue-200" },
            { label: "Semester",   color: "bg-violet-50 text-violet-700 ring-violet-200" },
            { label: "Section",    color: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
          ].map(({ label, color }, i, arr) => (
            <div key={label} className="flex items-center gap-3">
              <span
                className={`rounded-full px-4 py-1.5 text-sm font-medium ring-1 ring-inset ${color}`}
              >
                {label}
              </span>
              {i < arr.length - 1 && (
                <svg
                  className="h-4 w-4 shrink-0 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              )}
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-gray-500">
          Each department contains multiple courses → each course has multiple semesters
          → each semester has multiple sections.
        </p>
        <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-xs text-gray-500">
            Configure entities and relationships with full cascading updates in the structure builder.
          </p>
          <Link
            href="/admin/academic"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
          >
            <span>Open Structure Builder</span>
            <span>&rarr;</span>
          </Link>
        </div>
      </div>

      {/* ── API quick-reference ── */}
      <div className="rounded-xl border border-gray-200 bg-white px-6 py-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
          REST API Endpoints
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="pb-2 pr-6">Resource</th>
                <th className="pb-2 pr-6">Collection</th>
                <th className="pb-2">Single item</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {[
                ["Departments", "/api/departments", "/api/departments/[id]"],
                ["Courses",     "/api/courses",     "/api/courses/[id]"],
                ["Semesters",   "/api/semesters",   "/api/semesters/[id]"],
                ["Sections",    "/api/sections",    "/api/sections/[id]"],
              ].map(([resource, collection, single]) => (
                <tr key={resource} className="text-gray-700">
                  <td className="py-2 pr-6 font-medium">{resource}</td>
                  <td className="py-2 pr-6">
                    <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
                      {collection}
                    </code>
                  </td>
                  <td className="py-2">
                    <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
                      {single}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

