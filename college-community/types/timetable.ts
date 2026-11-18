// ─── Legacy (kept for backward compat with existing Timetable model) ──────────

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface ITimetableClass {
  _id?: string;
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
  startTime: string;
  endTime: string;
}

// ─── Weekly Timetable Types ───────────────────────────────────────────────────

export interface ITimeSlot {
  startTime: string;
  endTime: string;
}

export const DEFAULT_TIME_SLOTS: ITimeSlot[] = [
  { startTime: "09:00", endTime: "09:55" },
  { startTime: "09:55", endTime: "10:50" },
  { startTime: "11:00", endTime: "11:55" },
  { startTime: "11:55", endTime: "12:50" },
  { startTime: "13:20", endTime: "14:15" },
  { startTime: "14:15", endTime: "15:10" },
  { startTime: "15:10", endTime: "16:05" },
  { startTime: "16:05", endTime: "17:00" },
];

export interface IWeeklyClassEntry {
  _id?: string;
  slotIndex: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
}

// Keyed by lowercase day name: "monday", "tuesday", etc.
export type WeeklyScheduleMap = {
  monday: IWeeklyClassEntry[];
  tuesday: IWeeklyClassEntry[];
  wednesday: IWeeklyClassEntry[];
  thursday: IWeeklyClassEntry[];
  friday: IWeeklyClassEntry[];
};

export type DayTimeSlotsMap = {
  monday: ITimeSlot[];
  tuesday: ITimeSlot[];
  wednesday: ITimeSlot[];
  thursday: ITimeSlot[];
  friday: ITimeSlot[];
};

export interface AdminWeeklyTimetableItem {
  id: string;
  sectionId: string;
  semesterId: string;
  courseId: string;
  departmentId: string;
  cohortKey: string;
  timeSlots: ITimeSlot[];
  dayTimeSlots?: DayTimeSlotsMap;
  schedule: WeeklyScheduleMap;
  createdAt: string;
  updatedAt: string;
}

// ─── Override Types ───────────────────────────────────────────────────────────

export type OverrideScopeType = "all" | "department" | "cohort";
export type OverrideType = "holiday" | "day_schedule" | "slot_schedule";

export interface OverrideClassEntry {
  _id?: string;
  slotIndex?: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
}

export interface AdminOverrideItem {
  id: string;
  date: string;        // ISO string
  scopeType: OverrideScopeType;
  departmentId?: string;
  departmentName?: string;
  sectionId?: string;
  cohortKey?: string;
  overrideType: OverrideType;
  description?: string;
  replacementClasses?: OverrideClassEntry[];
  targetSlot?: { startTime: string; endTime: string };
  createdAt: string;
  updatedAt: string;
}

// ─── Cohort Option (for dropdown) ─────────────────────────────────────────────

export interface CohortOption {
  sectionId: string;
  semesterId: string;
  courseId: string;
  departmentId: string;
  label: string;           // e.g. "CSE > BTech > Semester 5 > Section A"
  cohortKey: string;       // canonical key stored in WeeklyTimetable
  departmentName: string;
  courseName: string;
  semesterName: string;
  sectionName: string;
}
