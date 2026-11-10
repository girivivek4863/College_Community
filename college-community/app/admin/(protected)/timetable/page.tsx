import {
  getAdminTimetables,
  getAdminCohortSuggestions,
} from "@/app/actions/admin-timetable";
import TimetableManager from "@/components/admin/TimetableManager";

export const metadata = {
  title: "Timetable Management — Admin Portal",
  description: "Configure daily class schedules, lecture periods, faculty allocations, and rooms for student cohorts.",
};

export default async function AdminTimetablePage() {
  const [timetables, suggestions] = await Promise.all([
    getAdminTimetables(),
    getAdminCohortSuggestions(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Daily Timetable System
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Organize lecture periods, assigned faculty, and room allocations by section and day of the week.
          </p>
        </div>
      </div>

      <TimetableManager
        initialTimetables={timetables}
        suggestedCohorts={suggestions}
      />
    </div>
  );
}

