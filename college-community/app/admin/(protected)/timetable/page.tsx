import { connection } from "next/server";
import {
  getAdminWeeklyTimetables,
  getAdminCohortOptions,
  getAdminOverrides,
} from "@/app/actions/admin-timetable";
import TimetableManager from "@/components/admin/TimetableManager";

export const instant = false;

export const metadata = {
  title: "Timetable & Schedule Management — Admin Portal",
  description:
    "Build master weekly schedules for every cohort, manage time slots, and configure overrides for holidays, events, and special schedules.",
};

export default async function AdminTimetablePage() {
  await connection();
  const [weeklyTimetables, cohortOptions, overrides] = await Promise.all([
    getAdminWeeklyTimetables(),
    getAdminCohortOptions(),
    getAdminOverrides(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Timetable & Schedule Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Build master weekly schedules for cohorts, configure time slots, and manage
            overrides for holidays, events, and special class days.
          </p>
        </div>
      </div>

      <TimetableManager
        initialWeeklyTimetables={weeklyTimetables}
        initialOverrides={overrides}
        cohortOptions={cohortOptions}
      />
    </div>
  );
}
