"use server";

import mongoose from "mongoose";
import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/db/connect";
import { verifyStudentAccess } from "@/lib/student-access";
import WeeklyTimetable from "@/models/WeeklyTimetable";
import TimetableOverride from "@/models/TimetableOverride";
import Student from "@/models/Student";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";
import { DayOfWeek, DAYS_OF_WEEK } from "@/types/timetable";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface StudentClassItem {
  id: string;
  slotIndex?: number;
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
  startTime: string;
  endTime: string;
}

export interface StudentTimetableData {
  cohortKey: string;
  classes: StudentClassItem[];
}

export type TodayViewMode =
  | "schedule"       // Normal weekly schedule
  | "holiday"        // Holiday override
  | "overridden"     // Day or slot override with new schedule
  | "saturday"       // Default Saturday = no classes
  | "sunday";        // Always no classes

export interface StudentTodayTimetableResponse {
  currentDay: string;
  isSunday: boolean;
  isSaturday: boolean;
  formattedDate: string;
  selectedDay: DayOfWeek | "Sunday";
  viewMode: TodayViewMode;
  holidayDescription?: string;      // Set when viewMode === "holiday"
  timetable: StudentTimetableData | null;
  availableDays: readonly string[];
  hasOverride: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function escapeRegex(text: string): string {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

function getCurrentDayInfo(): {
  dayName: string;
  isSunday: boolean;
  isSaturday: boolean;
  formattedDate: string;
  todayDateISO: string;   // "YYYY-MM-DD" in IST
} {
  const now = new Date();

  let dayName: string;
  let formattedDate: string;
  let todayDateISO: string;

  try {
    dayName = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      timeZone: "Asia/Kolkata",
    }).format(now);

    formattedDate = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(now);

    // Build ISO date string for IST
    const parts = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Kolkata",
    }).format(now);
    todayDateISO = parts; // en-CA gives YYYY-MM-DD
  } catch {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    dayName = days[now.getDay()];
    formattedDate = now.toLocaleDateString("en-US", {
      weekday: "long", month: "short", day: "numeric",
    });
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    todayDateISO = `${y}-${m}-${d}`;
  }

  const isSunday = dayName.toLowerCase() === "sunday";
  const isSaturday = dayName.toLowerCase() === "saturday";

  return { dayName, isSunday, isSaturday, formattedDate, todayDateISO };
}

/**
 * Calculates the calendar date corresponding to a given weekday in the current week.
 * This ensures that when a student navigates between Monday–Saturday, overrides
 * scheduled on specific dates of that week are faithfully resolved.
 */
function getDateForWeekday(targetDay: DayOfWeek | "Sunday"): { dateISO: string; formattedDate: string } {
  const now = new Date();

  // Extract current date in IST
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  let day = now.getDate();

  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
    const split = parts.split("-").map(Number);
    year = split[0];
    month = split[1];
    day = split[2];
  } catch {
    // Fallback to local server clock
  }

  const todayDate = new Date(Date.UTC(year, month - 1, day));
  const currentDayIndex = todayDate.getUTCDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

  const dayIndexMap: Record<string, number> = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };

  const targetDayIndex = dayIndexMap[targetDay] ?? 1;
  const diffDays = targetDayIndex - currentDayIndex;

  const targetDate = new Date(todayDate.getTime() + diffDays * 86400000);

  const tYear = targetDate.getUTCFullYear();
  const tMonth = String(targetDate.getUTCMonth() + 1).padStart(2, "0");
  const tDay = String(targetDate.getUTCDate()).padStart(2, "0");
  const targetDateISO = `${tYear}-${tMonth}-${tDay}`;

  const targetFormattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(targetDate);

  return { dateISO: targetDateISO, formattedDate: targetFormattedDate };
}

/**
 * Find the most specific override that applies to this student on a given date.
 * Priority: cohort > department > all
 */
async function findApplicableOverride(
  dateISO: string,
  sectionId?: string | null,
  departmentId?: string | null,
  cohortKey?: string | null
) {
  if (!dateISO) return null;

  // Date range: match the whole calendar day in UTC (override dates stored as midnight UTC)
  const startOfDay = new Date(dateISO + "T00:00:00.000Z");
  const endOfDay = new Date(dateISO + "T23:59:59.999Z");

  const overrides = await TimetableOverride.find({
    date: { $gte: startOfDay, $lte: endOfDay },
  }).lean();

  if (overrides.length === 0) return null;

  let best: any = null;

  for (const ov of overrides) {
    const scope = ov.scope;
    if (!scope) continue;

    if (scope.type === "all") {
      if (!best) best = ov;
    } else if (scope.type === "department" && departmentId) {
      const scopeDeptId = scope.departmentId?.toString();
      if (scopeDeptId && scopeDeptId === departmentId.toString()) {
        if (!best || best.scope?.type === "all") best = ov;
      }
    } else if (scope.type === "cohort") {
      const scopeSecId = scope.sectionId?.toString();
      const isSecMatch = !!(sectionId && scopeSecId && scopeSecId === sectionId.toString());
      const isCohortKeyMatch = !!(
        cohortKey &&
        scope.cohortKey &&
        scope.cohortKey.trim().toLowerCase() === cohortKey.trim().toLowerCase()
      );

      if (isSecMatch || isCohortKeyMatch) {
        best = ov; // Most specific: cohort override always wins!
      }
    }
  }

  return best;
}

function mapWeeklyClasses(classes: any[]): StudentClassItem[] {
  return (classes || []).map((c: any) => ({
    id: c._id?.toString() || Math.random().toString(),
    slotIndex: c.slotIndex,
    subjectName: c.subjectName,
    subjectCode: c.subjectCode,
    facultyName: c.facultyName,
    roomNumber: c.roomNumber,
    startTime: c.startTime,
    endTime: c.endTime,
  }));
}

function mapOverrideClasses(classes: any[]): StudentClassItem[] {
  return (classes || []).map((c: any) => ({
    id: c._id?.toString() || Math.random().toString(),
    slotIndex: c.slotIndex,
    subjectName: c.subjectName,
    subjectCode: c.subjectCode,
    facultyName: c.facultyName,
    roomNumber: c.roomNumber,
    startTime: c.startTime,
    endTime: c.endTime,
  }));
}

// ─── Main Server Action ───────────────────────────────────────────────────────

/**
 * Fetches the student's timetable for a given day, applying any overrides.
 * Uses the new WeeklyTimetable model keyed by sectionId or cohortKey.
 * Supports defensive session lookup if parameters are omitted.
 */
export async function getStudentTodayTimetable(params: {
  sectionId?: string;
  departmentId?: string;
  cohortKey?: string;
  branch?: string;
  yearOrSemester?: string;
  sectionName?: string;
  dayOverride?: DayOfWeek;
  targetDateISO?: string;
}): Promise<StudentTodayTimetableResponse> {
  const { dayName, isSunday, isSaturday, formattedDate, todayDateISO } = getCurrentDayInfo();

  const access = await verifyStudentAccess();
  if (!access.ok && access.reason === "blocked") {
    return {
      currentDay: dayName,
      isSunday,
      isSaturday,
      formattedDate,
      selectedDay: isSunday ? "Sunday" : (dayName as DayOfWeek),
      viewMode: isSunday ? "sunday" : "schedule",
      timetable: null,
      availableDays: DAYS_OF_WEEK,
      hasOverride: false,
    };
  }

  await dbConnect();

  // Resolve what day we're rendering
  let targetDay: DayOfWeek | null = null;
  let isViewingToday = true;

  if (params.dayOverride && (DAYS_OF_WEEK as readonly string[]).includes(params.dayOverride)) {
    targetDay = params.dayOverride;
    isViewingToday = targetDay === dayName;
  } else if (!isSunday && (DAYS_OF_WEEK as readonly string[]).includes(dayName)) {
    targetDay = dayName as DayOfWeek;
  }

  // Handle Sunday: always no classes
  if (isSunday && !params.dayOverride) {
    return {
      currentDay: "Sunday",
      isSunday: true,
      isSaturday: false,
      formattedDate,
      selectedDay: "Sunday",
      viewMode: "sunday",
      timetable: null,
      availableDays: DAYS_OF_WEEK,
      hasOverride: false,
    };
  }

  if (!targetDay) targetDay = "Monday";

  // Resolve student academic IDs defensively from DB if not supplied
  let sectionId = params.sectionId;
  let departmentId = params.departmentId;
  let cohortKey = params.cohortKey;
  let branch = params.branch;
  let yearOrSemester = params.yearOrSemester;
  let sectionName = params.sectionName;

  if (!sectionId || !cohortKey) {
    try {
      const { userId } = await auth();
      if (userId) {
        const studentDoc = await Student.findOne({ clerkId: userId }).lean();
        if (studentDoc) {
          if (!sectionId && studentDoc.sectionId) sectionId = studentDoc.sectionId.toString();
          if (!departmentId && studentDoc.departmentId) departmentId = studentDoc.departmentId.toString();
          if (!branch && studentDoc.branch) branch = studentDoc.branch;
          if (!yearOrSemester && studentDoc.yearOrSemester) yearOrSemester = studentDoc.yearOrSemester;

          if (!cohortKey && studentDoc.sectionId) {
            const [dept, course, sem, sec] = await Promise.all([
              studentDoc.departmentId ? Department.findById(studentDoc.departmentId).lean() : null,
              studentDoc.courseId ? Course.findById(studentDoc.courseId).lean() : null,
              studentDoc.semesterId ? Semester.findById(studentDoc.semesterId).lean() : null,
              Section.findById(studentDoc.sectionId).lean(),
            ]);
            if (sec && !sectionName) sectionName = (sec as any).name;
            if (dept && course && sem && sec) {
              const secName = (sec as any).name;
              const cleanSecName = secName?.startsWith("Section ") ? secName : `Section ${secName}`;
              cohortKey = `${(dept as any).name} > ${(course as any).name} > ${(sem as any).name} > ${cleanSecName}`;
            }
          }
        }
      }
    } catch {
      // Non-blocking fallback
    }
  }

  // Determine calendar date for this weekday in current week
  const weekdayDateInfo = getDateForWeekday(targetDay);
  const dateForOverrideLookup = params.targetDateISO || (isViewingToday ? todayDateISO : weekdayDateInfo.dateISO);
  const displayFormattedDate = isViewingToday ? formattedDate : weekdayDateInfo.formattedDate;

  // Check for overrides on this calendar date
  let activeOverride: any = null;
  if (dateForOverrideLookup) {
    activeOverride = await findApplicableOverride(
      dateForOverrideLookup,
      sectionId || null,
      departmentId || null,
      cohortKey || null
    );
  }

  // ── Handle Saturday ───────────────────────────────────────────────────────
  if (targetDay === "Saturday") {
    // Saturday is a holiday by default, UNLESS there's an override scheduling classes
    if (!activeOverride || activeOverride.overrideType === "holiday") {
      const desc = activeOverride?.description || "Saturday – College Holiday";
      return {
        currentDay: dayName,
        isSunday: false,
        isSaturday: true,
        formattedDate: displayFormattedDate,
        selectedDay: "Saturday",
        viewMode: "holiday",
        holidayDescription: desc,
        timetable: null,
        availableDays: DAYS_OF_WEEK,
        hasOverride: !!activeOverride,
      };
    }
  }

  // ── Handle Holiday Override ───────────────────────────────────────────────
  if (activeOverride && activeOverride.overrideType === "holiday") {
    return {
      currentDay: dayName,
      isSunday: false,
      isSaturday: isSaturday,
      formattedDate: displayFormattedDate,
      selectedDay: targetDay,
      viewMode: "holiday",
      holidayDescription: activeOverride.description || "College Holiday",
      timetable: null,
      availableDays: DAYS_OF_WEEK,
      hasOverride: true,
    };
  }

  // ── Handle Day/Slot Schedule Override ────────────────────────────────────
  if (
    activeOverride &&
    (activeOverride.overrideType === "day_schedule" || activeOverride.overrideType === "slot_schedule")
  ) {
    const overriddenClasses = mapOverrideClasses(activeOverride.replacementClasses || []);
    return {
      currentDay: dayName,
      isSunday: false,
      isSaturday: isSaturday,
      formattedDate: displayFormattedDate,
      selectedDay: targetDay,
      viewMode: "overridden",
      timetable: {
        cohortKey: activeOverride.scope?.cohortKey || cohortKey || "Override",
        classes: overriddenClasses,
      },
      availableDays: DAYS_OF_WEEK,
      hasOverride: true,
    };
  }

  // ── Fetch Normal Weekly Schedule ─────────────────────────────────────────
  let weeklyDoc: any = null;

  const queryConditions: any[] = [];

  if (sectionId) {
    queryConditions.push({ sectionId: sectionId });
    if (mongoose.Types.ObjectId.isValid(sectionId)) {
      queryConditions.push({ sectionId: new mongoose.Types.ObjectId(sectionId) });
    }
  }

  if (cohortKey?.trim()) {
    queryConditions.push({
      cohortKey: { $regex: new RegExp(`^${escapeRegex(cohortKey.trim())}$`, "i") },
    });
  }

  if (branch && sectionName) {
    const strippedSectionName = sectionName.replace(/^Section\s*/i, "").trim();
    queryConditions.push({
      cohortKey: {
        $regex: new RegExp(
          `${escapeRegex(branch)}.*Section\\s*${escapeRegex(strippedSectionName || sectionName)}`,
          "i"
        ),
      },
    });
  }

  if (queryConditions.length > 0) {
    weeklyDoc = await WeeklyTimetable.findOne({ $or: queryConditions }).lean();
  }

  if (!weeklyDoc && departmentId && sectionName) {
    const strippedSectionName = sectionName.replace(/^Section\s*/i, "").trim();
    const deptObjId = mongoose.Types.ObjectId.isValid(departmentId)
      ? new mongoose.Types.ObjectId(departmentId)
      : departmentId;
    weeklyDoc = await WeeklyTimetable.findOne({
      departmentId: deptObjId,
      cohortKey: { $regex: new RegExp(`Section\\s*${escapeRegex(strippedSectionName || sectionName)}`, "i") },
    }).lean();
  }

  if (!weeklyDoc) {
    return {
      currentDay: dayName,
      isSunday: false,
      isSaturday: isSaturday,
      formattedDate: displayFormattedDate,
      selectedDay: targetDay,
      viewMode: "schedule",
      timetable: null,
      availableDays: DAYS_OF_WEEK,
      hasOverride: false,
    };
  }

  // Get classes for the target day
  const dayKey = targetDay.toLowerCase() as keyof typeof weeklyDoc;
  const dayData = weeklyDoc[dayKey];
  const classes = mapWeeklyClasses(dayData?.classes || []);

  return {
    currentDay: dayName,
    isSunday: false,
    isSaturday: isSaturday,
    formattedDate: displayFormattedDate,
    selectedDay: targetDay,
    viewMode: "schedule",
    timetable: classes.length > 0
      ? { cohortKey: weeklyDoc.cohortKey, classes }
      : null,
    availableDays: DAYS_OF_WEEK,
    hasOverride: false,
  };
}
