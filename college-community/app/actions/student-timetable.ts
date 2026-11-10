"use server";

import { dbConnect } from "@/lib/db/connect";
import Timetable from "@/models/Timetable";
import { DayOfWeek, DAYS_OF_WEEK } from "@/types/timetable";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface StudentClassItem {
  id: string;
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
  startTime: string;
  endTime: string;
}

export interface StudentTimetableData {
  id: string;
  cohort: string;
  dayOfWeek: DayOfWeek;
  classes: StudentClassItem[];
}

export interface StudentTodayTimetableResponse {
  currentDay: string; // e.g. "Monday", "Tuesday", "Sunday"
  isSunday: boolean;
  formattedDate: string;
  selectedDay: DayOfWeek | "Sunday";
  timetable: StudentTimetableData | null;
  availableDays: readonly string[];
}

// ─── Helper: Determine Current Day in College Timezone ─────────────────────────

function getCurrentDayInfo(): {
  dayName: string;
  isSunday: boolean;
  formattedDate: string;
} {
  const now = new Date();

  // Primary: IST timezone (standard for Indian college campuses)
  let dayName: string;
  let formattedDate: string;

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
  } catch {
    // Fallback to local server time
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    dayName = days[now.getDay()];
    formattedDate = now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
  }

  const isSunday = dayName.toLowerCase() === "sunday";

  return { dayName, isSunday, formattedDate };
}

function escapeRegex(text: string): string {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

// ─── Server Action: Fetch Student's Timetable for Today or Selected Day ────────

export async function getStudentTodayTimetable(params: {
  branch: string;
  yearOrSemester?: string;
  sectionName?: string;
  dayOverride?: DayOfWeek;
}): Promise<StudentTodayTimetableResponse> {
  await dbConnect();

  const { dayName, isSunday, formattedDate } = getCurrentDayInfo();

  // If a specific weekday is requested, use it; otherwise use today's weekday
  let targetDay: DayOfWeek | null = null;

  if (params.dayOverride && DAYS_OF_WEEK.includes(params.dayOverride)) {
    targetDay = params.dayOverride;
  } else if (!isSunday && (DAYS_OF_WEEK as readonly string[]).includes(dayName)) {
    targetDay = dayName as DayOfWeek;
  }

  // If today is Sunday and no override was requested, return early with isSunday: true
  if (isSunday && !params.dayOverride) {
    return {
      currentDay: "Sunday",
      isSunday: true,
      formattedDate,
      selectedDay: "Sunday",
      timetable: null,
      availableDays: DAYS_OF_WEEK,
    };
  }

  if (!targetDay) {
    targetDay = "Monday"; // Fallback if needed
  }

  // Build candidate search cohort keys
  const branch = params.branch?.trim() || "";
  const semMatch = params.yearOrSemester?.match(/\d+/);
  const semNumber = semMatch ? semMatch[0] : "";
  const section = params.sectionName?.trim() || "";

  // Derive acronym from branch (e.g. "Computer Science & Engineering" -> "CSE")
  const acronym = branch
    .split(/\s+/)
    .filter((w) => w.length > 0 && !["and", "&", "of", "in"].includes(w.toLowerCase()))
    .map((w) => w[0].toUpperCase())
    .join("");

  const candidateCohorts: string[] = [];

  // Specific candidates (highest priority)
  if (acronym && semNumber && section) {
    candidateCohorts.push(`${acronym} Sem ${semNumber} Section ${section}`);
    candidateCohorts.push(`${acronym} Sem ${semNumber} Sec ${section}`);
  }
  if (branch && semNumber && section) {
    candidateCohorts.push(`${branch} Sem ${semNumber} Section ${section}`);
  }
  if (acronym && semNumber) {
    candidateCohorts.push(`${acronym} Sem ${semNumber}`);
  }
  if (branch && semNumber) {
    candidateCohorts.push(`${branch} Sem ${semNumber}`);
  }
  if (branch) {
    candidateCohorts.push(branch);
  }
  if (acronym && acronym.length >= 2) {
    candidateCohorts.push(acronym);
  }
  if (section) {
    candidateCohorts.push(`Section ${section}`);
  }

  // Construct MongoDB $or queries
  const orConditions: any[] = [
    { cohort: { $regex: /^all$/i } },
  ];

  for (const c of candidateCohorts) {
    orConditions.push({ cohort: { $regex: new RegExp(`^${escapeRegex(c)}$`, "i") } });
  }

  if (branch) {
    orConditions.push({ cohort: { $regex: new RegExp(escapeRegex(branch), "i") } });
  }

  // Query MongoDB
  const timetables = await Timetable.find({
    dayOfWeek: targetDay,
    $or: orConditions,
  }).lean();

  let matchedDoc: any = null;

  if (timetables.length > 0) {
    // Prioritize the most specific cohort match
    matchedDoc = timetables[0];

    for (const c of candidateCohorts) {
      const exact = timetables.find(
        (t: any) => t.cohort.toLowerCase() === c.toLowerCase()
      );
      if (exact) {
        matchedDoc = exact;
        break;
      }
    }
  }

  let timetableData: StudentTimetableData | null = null;

  if (matchedDoc && Array.isArray(matchedDoc.classes) && matchedDoc.classes.length > 0) {
    timetableData = {
      id: matchedDoc._id.toString(),
      cohort: matchedDoc.cohort,
      dayOfWeek: matchedDoc.dayOfWeek as DayOfWeek,
      classes: matchedDoc.classes.map((c: any) => ({
        id: c._id ? c._id.toString() : Math.random().toString(),
        subjectName: c.subjectName,
        subjectCode: c.subjectCode,
        facultyName: c.facultyName,
        roomNumber: c.roomNumber,
        startTime: c.startTime,
        endTime: c.endTime,
      })),
    };
  }

  return {
    currentDay: dayName,
    isSunday,
    formattedDate,
    selectedDay: targetDay,
    timetable: timetableData,
    availableDays: DAYS_OF_WEEK,
  };
}
