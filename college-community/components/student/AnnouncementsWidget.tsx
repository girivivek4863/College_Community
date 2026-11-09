import { StudentAnnouncement } from "@/app/actions/announcements";
import { AnnouncementType } from "@/models/Announcement";

interface AnnouncementsWidgetProps {
  announcements: StudentAnnouncement[];
  cohortName?: string;
}

export default function AnnouncementsWidget({
  announcements,
  cohortName,
}: AnnouncementsWidgetProps) {
  const getTypeBadge = (type: AnnouncementType) => {
    switch (type) {
      case "Urgent":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
            <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-ping shrink-0" />
            Urgent Notice
          </span>
        );
      case "Exam":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600 shrink-0" />
            Exam Circular
          </span>
        );
      case "Event":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
            Campus Event
          </span>
        );
      case "General":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-200">
            <span className="h-1.5 w-1.5 rounded-full bg-gray-500 shrink-0" />
            General Update
          </span>
        );
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200/90 bg-white p-6 sm:p-7 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 font-bold">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 tracking-tight">
              Important Announcements
            </h2>
            <p className="text-xs text-gray-500">
              {cohortName ? `Filtered for ${cohortName} & campus-wide` : "Official university circulars"}
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
          {announcements.length} Recent
        </span>
      </div>

      {/* Announcements List */}
      {announcements.length > 0 ? (
        <div className="divide-y divide-gray-100">
          {announcements.map((item) => {
            const formattedDate = new Date(item.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });

            return (
              <article key={item.id} className="py-4 first:pt-0 last:pb-0 group">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getTypeBadge(item.type)}
                    {item.targetCohort && item.targetCohort.toLowerCase() !== "all" && (
                      <span className="text-[11px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded">
                        {item.targetCohort}
                      </span>
                    )}
                  </div>
                  <time className="text-xs text-gray-400 font-medium" dateTime={item.createdAt}>
                    {formattedDate}
                  </time>
                </div>

                <h3 className="font-bold text-gray-900 text-sm sm:text-base group-hover:text-indigo-600 transition">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="py-8 text-center text-xs text-gray-400 space-y-1">
          <svg className="mx-auto h-8 w-8 text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
          </svg>
          <p className="font-medium text-gray-500">No active announcements for your cohort.</p>
          <p>Official notices and alerts from the department office will appear here.</p>
        </div>
      )}
    </div>
  );
}

