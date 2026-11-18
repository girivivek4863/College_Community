"use client";

import { useState, useTransition, useMemo } from "react";
import {
  StudentTodayTimetableResponse,
  getStudentTodayTimetable,
} from "@/app/actions/student-timetable";
import { DayOfWeek, DAYS_OF_WEEK } from "@/types/timetable";

interface TodayTimetableWidgetProps {
  initialData: StudentTodayTimetableResponse;
  sectionId?: string;
  departmentId?: string;
  cohortKey?: string;
  // Legacy fallback
  branch?: string;
  yearOrSemester?: string;
  sectionName?: string;
}

export default function TodayTimetableWidget({
  initialData,
  sectionId,
  departmentId,
  cohortKey,
  branch,
  yearOrSemester,
  sectionName,
}: TodayTimetableWidgetProps) {
  const [data, setData] = useState<StudentTodayTimetableResponse>(initialData);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | "Sunday">(
    initialData.selectedDay
  );
  const [isPending, startTransition] = useTransition();

  const isTodayActive =
    (data.currentDay.toLowerCase() === "sunday" && selectedDay === "Sunday") ||
    data.currentDay === selectedDay;

  const handleSelectDay = (day: DayOfWeek) => {
    if (day === selectedDay && !isPending) return;
    setSelectedDay(day);
    startTransition(async () => {
      const res = await getStudentTodayTimetable({
        sectionId,
        departmentId,
        cohortKey,
        branch,
        yearOrSemester,
        sectionName,
        dayOverride: day,
      });
      setData(res);
    });
  };

  const handleSelectToday = () => {
    const today = initialData.currentDay;
    if (today.toLowerCase() === "sunday") {
      setSelectedDay("Sunday");
      setData(initialData);
    } else {
      handleSelectDay(today as DayOfWeek);
    }
  };

  // Real-time class status (only relevant when today is selected)
  const currentMinutesFromMidnight = useMemo(() => {
    if (!isTodayActive) return null;
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat("en-US", {
        hour: "numeric", minute: "numeric", hour12: false, timeZone: "Asia/Kolkata",
      }).formatToParts(now);
      const h = parseInt(parts.find((p) => p.type === "hour")?.value || "0", 10);
      const m = parseInt(parts.find((p) => p.type === "minute")?.value || "0", 10);
      return h * 60 + m;
    } catch {
      const now = new Date();
      return now.getHours() * 60 + now.getMinutes();
    }
  }, [isTodayActive]);

  const getClassStatus = (startTime: string, endTime: string) => {
    if (!isTodayActive || currentMinutesFromMidnight === null) return "scheduled";
    const startMin = parseTimeToMinutes(startTime);
    const endMin = parseTimeToMinutes(endTime);
    if (startMin === null || endMin === null) return "scheduled";
    if (currentMinutesFromMidnight >= startMin && currentMinutesFromMidnight <= endMin) return "ongoing";
    if (currentMinutesFromMidnight > endMin) return "completed";
    return "upcoming";
  };

  const viewMode = data.viewMode;

  return (
    <div className="rounded-2xl border border-gray-200/90 bg-white shadow-sm overflow-hidden transition-all">
      {/* ── Widget Header ── */}
      <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-gray-50/80 via-white to-gray-50/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#c01026] text-white flex items-center justify-center font-bold shadow-md shadow-red-700/20 shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-gray-900 tracking-tight">
                  Daily Class Planner
                </h2>
                {isTodayActive && viewMode !== "sunday" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-800 border border-neutral-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#c01026] animate-pulse" />
                    Today ({data.currentDay})
                  </span>
                )}
                {data.hasOverride && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                    ⚡ Override Active
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {data.formattedDate} • {cohortKey || branch || "Academic Schedule"}
              </p>
            </div>
          </div>

          {!isTodayActive && (
            <button
              onClick={handleSelectToday}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#c01026] bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition shrink-0"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
              </svg>
              Jump to Today
            </button>
          )}
        </div>

        {/* ── Day Selector Pills ── */}
        <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {DAYS_OF_WEEK.map((day) => {
            const isSelected = selectedDay === day;
            const isToday = data.currentDay === day;
            return (
              <button
                key={day}
                onClick={() => handleSelectDay(day)}
                className={`relative px-3 py-1.5 text-xs font-semibold rounded-xl shrink-0 transition-all ${
                  isSelected
                    ? "bg-[#c01026] text-white shadow-sm shadow-red-700/20 scale-102"
                    : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200/80"
                }`}
              >
                <span>{day.slice(0, 3)}</span>
                {isToday && (
                  <span
                    className={`ml-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                      isSelected ? "bg-white" : "bg-[#c01026]"
                    }`}
                    title="Today"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Schedule Body ── */}
      <div className="p-6 relative">
        {/* Loading overlay */}
        {isPending && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white shadow-lg border border-gray-200 text-xs font-semibold text-[#c01026]">
              <div className="w-3.5 h-3.5 border-2 border-[#c01026] border-t-transparent rounded-full animate-spin" />
              Loading {selectedDay} Schedule...
            </div>
          </div>
        )}

        {/* Sunday */}
        {viewMode === "sunday" ? (
          <SundayView />
        ) : viewMode === "holiday" || viewMode === "saturday" ? (
          /* Holiday Banner */
          <HolidayView
            description={data.holidayDescription}
            isSaturday={selectedDay === "Saturday"}
          />
        ) : viewMode === "overridden" && data.timetable ? (
          /* Override Schedule */
          <OverriddenScheduleView
            timetable={data.timetable}
            selectedDay={selectedDay as DayOfWeek}
            getClassStatus={getClassStatus}
          />
        ) : data.timetable && data.timetable.classes.length > 0 ? (
          /* Normal Schedule */
          <NormalScheduleView
            timetable={data.timetable}
            selectedDay={selectedDay as DayOfWeek}
            getClassStatus={getClassStatus}
          />
        ) : (
          /* Empty State */
          <EmptyDayView selectedDay={selectedDay as string} />
        )}
      </div>
    </div>
  );
}

// ─── Sub-Views ────────────────────────────────────────────────────────────────

function SundayView() {
  return (
    <div className="py-12 px-4 text-center">
      <div className="h-16 w-16 rounded-2xl bg-gray-100 text-gray-600 flex items-center justify-center mx-auto mb-4 shadow-sm border border-gray-200">
        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
        </svg>
      </div>
      <h3 className="text-base font-bold text-gray-900">No classes today! Enjoy your day off.</h3>
      <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
        Sunday is an academic rest day. Relax, recharge, or review materials in the Academic Resources hub.
      </p>
    </div>
  );
}

function HolidayView({ description, isSaturday }: { description?: string; isSaturday?: boolean }) {
  return (
    <div className="py-10 px-4">
      {/* Holiday Banner */}
      <div className="rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-6 text-center max-w-md mx-auto shadow-sm">
        <div className="text-4xl mb-3">{isSaturday ? "🌅" : "🏖️"}</div>
        <h3 className="text-lg font-extrabold text-red-800 tracking-tight">
          {isSaturday ? "Weekend Holiday" : "College Holiday"}
        </h3>
        {description && (
          <p className="mt-2 text-sm font-semibold text-red-700 bg-white/60 px-4 py-2 rounded-xl inline-block border border-red-200">
            {description}
          </p>
        )}
        <p className="mt-3 text-xs text-red-600/80">
          {isSaturday
            ? "No regular classes on Saturday. The admin may schedule special sessions via Overrides."
            : "No classes scheduled for this date. Check back for any updates from your college administration."}
        </p>
      </div>
    </div>
  );
}

function OverriddenScheduleView({
  timetable, selectedDay, getClassStatus,
}: {
  timetable: { cohortKey: string; classes: any[] };
  selectedDay: DayOfWeek;
  getClassStatus: (s: string, e: string) => string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-1">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
          ⚡ Special Schedule Override
        </span>
        <span className="text-xs text-gray-500 font-medium">
          {selectedDay} • {timetable.classes.length} Class{timetable.classes.length !== 1 ? "es" : ""}
        </span>
      </div>
      <ClassTimeline classes={timetable.classes} getClassStatus={getClassStatus} />
    </div>
  );
}

function NormalScheduleView({
  timetable, selectedDay, getClassStatus,
}: {
  timetable: { cohortKey: string; classes: any[] };
  selectedDay: DayOfWeek;
  getClassStatus: (s: string, e: string) => string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-1">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          {selectedDay} Lecture Schedule ({timetable.classes.length} Classes)
        </span>
        <span className="text-xs text-gray-400 font-medium truncate max-w-[200px]">
          {timetable.cohortKey}
        </span>
      </div>
      <ClassTimeline classes={timetable.classes} getClassStatus={getClassStatus} />
    </div>
  );
}

function ClassTimeline({
  classes, getClassStatus,
}: {
  classes: any[];
  getClassStatus: (s: string, e: string) => string;
}) {
  return (
    <div className="relative pl-6 sm:pl-8 space-y-4 before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-200">
      {classes.map((cls, idx) => {
        const status = getClassStatus(cls.startTime, cls.endTime);
        return (
          <div key={cls.id || idx} className="relative group">
            {/* Timeline node */}
            <div
              className={`absolute -left-6 sm:-left-8 top-3.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 flex items-center justify-center transition-all ${
                status === "ongoing"
                  ? "bg-emerald-500 border-white ring-4 ring-emerald-100 shadow-sm"
                  : status === "completed"
                  ? "bg-gray-300 border-white text-white"
                  : "bg-white border-gray-400 text-gray-700 group-hover:border-[#c01026] group-hover:text-[#c01026] group-hover:scale-110"
              }`}
            >
              {status === "ongoing" ? (
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
              ) : status === "completed" ? (
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              ) : (
                <span className="text-[10px] font-bold">{idx + 1}</span>
              )}
            </div>

            {/* Class Card */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-xs ${
                status === "ongoing"
                  ? "border-emerald-300 bg-gradient-to-r from-emerald-50/40 via-white to-emerald-50/20 shadow-md shadow-emerald-500/5 ring-1 ring-emerald-400/30"
                  : status === "completed"
                  ? "border-gray-200/70 bg-gray-50/50 opacity-75"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-md"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100/80">
                      {cls.subjectCode}
                    </span>
                    {status === "ongoing" && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500 text-white animate-pulse shadow-xs">
                        LIVE NOW
                      </span>
                    )}
                    {status === "completed" && (
                      <span className="text-[11px] font-semibold text-gray-500 bg-gray-200/80 px-2 py-0.5 rounded-md">
                        Completed
                      </span>
                    )}
                    <span className="text-xs text-gray-400 font-medium hidden sm:inline">
                      Period #{idx + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-gray-900 group-hover:text-[#c01026] transition">
                    {cls.subjectName}
                  </h3>
                </div>

                {/* Time Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 text-gray-800 text-xs font-bold shrink-0 self-start">
                  <svg className="w-3.5 h-3.5 text-gray-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{cls.startTime} – {cls.endTime}</span>
                </div>
              </div>

              {/* Faculty & Room */}
              <div className="mt-3.5 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px]">
                    {cls.facultyName ? cls.facultyName.charAt(0) : "P"}
                  </div>
                  <span className="font-medium text-gray-700">
                    Faculty: <strong className="font-semibold text-gray-900">{cls.facultyName}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-700 bg-gray-100/80 px-2.5 py-1 rounded-lg font-medium">
                  <svg className="w-3.5 h-3.5 text-neutral-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                  </svg>
                  <span>Room: <strong className="font-bold text-gray-900">{cls.roomNumber}</strong></span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EmptyDayView({ selectedDay }: { selectedDay: string }) {
  return (
    <div className="py-12 px-4 text-center">
      <div className="h-14 w-14 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-3">
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
      </div>
      <h3 className="text-sm font-bold text-gray-900">No classes scheduled for {selectedDay}</h3>
      <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
        Your college administration hasn&apos;t added any class periods for {selectedDay} for this cohort yet.
      </p>
    </div>
  );
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function parseTimeToMinutes(timeStr: string): number | null {
  if (!timeStr) return null;
  // Handle HH:MM (24-hour)
  const match24 = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    return parseInt(match24[1], 10) * 60 + parseInt(match24[2], 10);
  }
  // Handle 12-hour format
  const match12 = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match12) return null;
  let hours = parseInt(match12[1], 10);
  const minutes = parseInt(match12[2], 10);
  const modifier = match12[3]?.toUpperCase();
  if (modifier === "PM" && hours < 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}
