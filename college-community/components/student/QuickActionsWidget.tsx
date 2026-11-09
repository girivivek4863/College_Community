import Link from "next/link";
import { ResourceCounts } from "@/app/actions/student-resources";

interface QuickActionsWidgetProps {
  counts: ResourceCounts;
  cohortName?: string;
}

export default function QuickActionsWidget({ counts, cohortName }: QuickActionsWidgetProps) {
  const actions = [
    {
      title: "Course Syllabus",
      type: "Syllabus",
      count: counts.Syllabus,
      description: "Official curriculum, module breakdowns, and course outcomes",
      href: "/dashboard/resources?type=Syllabus",
      badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
      iconBg: "bg-amber-100 text-amber-700",
      hoverBorder: "hover:border-amber-300 hover:shadow-amber-500/5",
      // Book icon
      iconPath:
        "M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25",
    },
    {
      title: "Academic Calendar",
      type: "Academic Calendar",
      count: counts["Academic Calendar"],
      description: "Official term schedule, exam dates, vacation lists, and events",
      href: "/dashboard/resources?type=Academic Calendar",
      badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
      iconBg: "bg-purple-100 text-purple-700",
      hoverBorder: "hover:border-purple-300 hover:shadow-purple-500/5",
      // Calendar icon
      iconPath:
        "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z",
    },
    {
      title: "Previous Year Questions",
      type: "PYQ",
      count: counts.PYQ,
      description: "Mid-term & end-semester question banks with solutions",
      href: "/dashboard/resources?type=PYQ",
      badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
      iconBg: "bg-emerald-100 text-emerald-700",
      hoverBorder: "hover:border-emerald-300 hover:shadow-emerald-500/5",
      // Document Check / Archive icon
      iconPath:
        "M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z",
    },
    {
      title: "Lecture Notes & Materials",
      type: "Notes",
      count: counts.Notes,
      description: "Faculty slide decks, lab manuals, and peer-shared materials",
      href: "/dashboard/resources?type=Notes",
      badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
      iconBg: "bg-blue-100 text-blue-700",
      hoverBorder: "hover:border-blue-300 hover:shadow-blue-500/5",
      // Document text icon
      iconPath:
        "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z",
    },
  ];

  return (
    <div className="rounded-2xl border border-gray-200/90 bg-white p-6 sm:p-7 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100 mb-6">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">Academic Resources Hub</h2>
          <p className="text-xs text-gray-500">
            {cohortName ? `Available documents for ${cohortName}` : "Direct access to course documents"}
          </p>
        </div>
        <Link
          href="/dashboard/resources"
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline self-start sm:self-auto inline-flex items-center gap-1"
        >
          <span>Browse All Documents ({counts.total})</span>
          <span>&rarr;</span>
        </Link>
      </div>

      {/* 2x2 Grid of Clickable Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {actions.map((item) => (
          <Link
            key={item.type}
            href={item.href}
            className={`group rounded-xl border border-gray-200/80 bg-gray-50/50 p-5 hover:bg-white hover:shadow-md transition-all duration-200 flex flex-col justify-between ${item.hoverBorder}`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d={item.iconPath} />
                  </svg>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${item.badgeColor}`}>
                  {item.count} {item.count === 1 ? "File" : "Files"}
                </span>
              </div>

              <h3 className="font-bold text-gray-900 text-sm sm:text-base group-hover:text-indigo-600 transition">
                {item.title}
              </h3>
              <p className="mt-1 text-xs text-gray-500 line-clamp-2 leading-relaxed">
                {item.description}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-gray-100/80 flex items-center justify-between text-xs font-semibold text-gray-600 group-hover:text-indigo-600 transition">
              <span>Access files</span>
              <span className="transform group-hover:translate-x-1 transition">&rarr;</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

