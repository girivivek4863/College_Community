"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import { getTodayISTDate, normalizeOverrideDate } from "@/lib/date";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";
import WeeklyTimetable, { DEFAULT_TIME_SLOTS } from "@/models/WeeklyTimetable";
import TimetableOverride from "@/models/TimetableOverride";
import Timetable from "@/models/Timetable";
import { DayOfWeek, DAYS_OF_WEEK } from "@/types/timetable";
import type {
  AdminWeeklyTimetableItem,
  WeeklyScheduleMap,
  DayTimeSlotsMap,
  ITimeSlot,
  IWeeklyClassEntry,
  CohortOption,
  AdminOverrideItem,
  OverrideScopeType,
  OverrideType,
  OverrideClassEntry,
} from "@/types/timetable";

// ─── Security Check Helper ────────────────────────────────────────────────────

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  if (!token) throw new Error("Unauthorized: Admin authentication required.");
  try {
    return await verifyAdminJwt(token);
  } catch {
    throw new Error("Unauthorized: Invalid or expired admin session.");
  }
}

// ─── Helper: Normalize Day Name & Time Slots ──────────────────────────────────

function toDayKey(day: string): keyof WeeklyScheduleMap {
  return day.toLowerCase() as keyof WeeklyScheduleMap;
}

function sanitizeTimeSlots(slots?: ITimeSlot[]): ITimeSlot[] {
  const source = Array.isArray(slots) && slots.length > 0 ? slots : DEFAULT_TIME_SLOTS;
  const count = Math.max(source.length, DEFAULT_TIME_SLOTS.length);
  const result: ITimeSlot[] = [];
  for (let i = 0; i < count; i++) {
    const fallback = DEFAULT_TIME_SLOTS[i] || { startTime: "00:00", endTime: "00:00" };
    const s = source[i];
    const startTime = (s?.startTime && typeof s.startTime === "string" && s.startTime.trim())
      ? s.startTime.trim()
      : fallback.startTime || "00:00";
    const endTime = (s?.endTime && typeof s.endTime === "string" && s.endTime.trim())
      ? s.endTime.trim()
      : fallback.endTime || "00:00";
    result.push({ startTime, endTime });
  }
  return result;
}

function mapDocToWeeklyItem(doc: any): AdminWeeklyTimetableItem {
  const rootSlots = sanitizeTimeSlots(doc.timeSlots);

  const mapDaySlots = (dayData: any): ITimeSlot[] => {
    if (dayData?.timeSlots && Array.isArray(dayData.timeSlots) && dayData.timeSlots.length > 0) {
      return sanitizeTimeSlots(dayData.timeSlots);
    }
    return rootSlots.map((s: any) => ({ ...s }));
  };

  const mapDay = (dayData: any): IWeeklyClassEntry[] =>
    (dayData?.classes || []).map((c: any) => ({
      _id: c._id?.toString(),
      slotIndex: c.slotIndex ?? 0,
      startTime: c.startTime,
      endTime: c.endTime,
      subjectName: c.subjectName,
      subjectCode: c.subjectCode,
      facultyName: c.facultyName,
      roomNumber: c.roomNumber,
    }));

  return {
    id: doc._id.toString(),
    sectionId: doc.sectionId?.toString() || "",
    semesterId: doc.semesterId?.toString() || "",
    courseId: doc.courseId?.toString() || "",
    departmentId: doc.departmentId?.toString() || "",
    cohortKey: doc.cohortKey || "",
    timeSlots: rootSlots,
    dayTimeSlots: {
      monday: mapDaySlots(doc.monday),
      tuesday: mapDaySlots(doc.tuesday),
      wednesday: mapDaySlots(doc.wednesday),
      thursday: mapDaySlots(doc.thursday),
      friday: mapDaySlots(doc.friday),
    },
    schedule: {
      monday: mapDay(doc.monday),
      tuesday: mapDay(doc.tuesday),
      wednesday: mapDay(doc.wednesday),
      thursday: mapDay(doc.thursday),
      friday: mapDay(doc.friday),
    },
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

// ─── Cohort Options ───────────────────────────────────────────────────────────

/**
 * Returns all valid cohort combinations from the academic structure DB.
 * Only sections that have been explicitly created are returned.
 */
export async function getAdminCohortOptions(): Promise<CohortOption[]> {
  await requireAdmin();
  await dbConnect();

  const [departments, courses, semesters, sections] = await Promise.all([
    Department.find().sort({ name: 1 }).lean(),
    Course.find().sort({ name: 1 }).lean(),
    Semester.find().sort({ number: 1, name: 1 }).lean(),
    Section.find().sort({ name: 1 }).lean(),
  ]);

  const deptMap = new Map(departments.map((d: any) => [d._id.toString(), d.name]));
  const courseMap = new Map(courses.map((c: any) => [c._id.toString(), { name: c.name, departmentId: c.departmentId?.toString() }]));
  const semMap = new Map(semesters.map((s: any) => [s._id.toString(), { name: s.name || `Semester ${s.number || 1}`, number: s.number, courseId: s.courseId?.toString() }]));

  const options: CohortOption[] = [];

  for (const sec of sections as any[]) {
    const secId = sec._id.toString();
    const semId = sec.semesterId?.toString();
    const sem = semMap.get(semId);
    if (!sem) continue;
    const courseId = sem.courseId;
    const course = courseMap.get(courseId);
    if (!course) continue;
    const deptId = course.departmentId;
    const deptName = deptMap.get(deptId);
    if (!deptName) continue;

    const cohortKey = `${deptName} > ${course.name} > ${sem.name} > Section ${sec.name}`;
    const label = cohortKey;

    options.push({
      sectionId: secId,
      semesterId: semId,
      courseId,
      departmentId: deptId,
      label,
      cohortKey,
      departmentName: deptName,
      courseName: course.name,
      semesterName: sem.name,
      sectionName: sec.name,
    });
  }

  return options;
}

// ─── Weekly Timetable CRUD ────────────────────────────────────────────────────

export async function getAdminWeeklyTimetables(): Promise<AdminWeeklyTimetableItem[]> {
  await requireAdmin();
  await dbConnect();

  const docs = await WeeklyTimetable.find().sort({ cohortKey: 1 }).lean();
  return docs.map(mapDocToWeeklyItem);
}

export interface SaveWeeklyTimetableInput {
  id?: string;
  sectionId: string;
  semesterId: string;
  courseId: string;
  departmentId: string;
  cohortKey: string;
  timeSlots?: ITimeSlot[];
  dayTimeSlots?: DayTimeSlotsMap;
  schedule: WeeklyScheduleMap;
}

export async function saveWeeklyTimetable(
  data: SaveWeeklyTimetableInput
): Promise<{ success: boolean; message: string; timetable?: AdminWeeklyTimetableItem }> {
  await requireAdmin();
  await dbConnect();

  if (!data.sectionId) return { success: false, message: "Section is required." };
  if (!data.cohortKey?.trim()) return { success: false, message: "Cohort key is required." };

  // Validate class entries in each day
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday"] as const;
  for (const day of days) {
    const classes = data.schedule[day] || [];
    for (let i = 0; i < classes.length; i++) {
      const c = classes[i];
      if (!c.subjectName?.trim()) return { success: false, message: `${day} Period ${i + 1}: Subject name required.` };
      if (!c.subjectCode?.trim()) return { success: false, message: `${day} Period ${i + 1}: Subject code required.` };
      if (!c.facultyName?.trim()) return { success: false, message: `${day} Period ${i + 1}: Faculty name required.` };
      if (!c.roomNumber?.trim()) return { success: false, message: `${day} Period ${i + 1}: Room/lab required.` };
    }
  }

  const defaultSlots = sanitizeTimeSlots(data.timeSlots);
  const rawDaySlots = data.dayTimeSlots || {
    monday: defaultSlots,
    tuesday: defaultSlots,
    wednesday: defaultSlots,
    thursday: defaultSlots,
    friday: defaultSlots,
  };

  const dayTimeSlots: DayTimeSlotsMap = {
    monday: sanitizeTimeSlots(rawDaySlots.monday),
    tuesday: sanitizeTimeSlots(rawDaySlots.tuesday),
    wednesday: sanitizeTimeSlots(rawDaySlots.wednesday),
    thursday: sanitizeTimeSlots(rawDaySlots.thursday),
    friday: sanitizeTimeSlots(rawDaySlots.friday),
  };

  const updatePayload = {
    sectionId: data.sectionId,
    semesterId: data.semesterId,
    courseId: data.courseId,
    departmentId: data.departmentId,
    cohortKey: data.cohortKey.trim(),
    timeSlots: dayTimeSlots.monday || defaultSlots,
    monday: {
      timeSlots: dayTimeSlots.monday || defaultSlots,
      classes: data.schedule.monday || [],
    },
    tuesday: {
      timeSlots: dayTimeSlots.tuesday || defaultSlots,
      classes: data.schedule.tuesday || [],
    },
    wednesday: {
      timeSlots: dayTimeSlots.wednesday || defaultSlots,
      classes: data.schedule.wednesday || [],
    },
    thursday: {
      timeSlots: dayTimeSlots.thursday || defaultSlots,
      classes: data.schedule.thursday || [],
    },
    friday: {
      timeSlots: dayTimeSlots.friday || defaultSlots,
      classes: data.schedule.friday || [],
    },
  };

  let savedDoc: any;

  if (data.id) {
    savedDoc = await WeeklyTimetable.findByIdAndUpdate(data.id, updatePayload, {
      new: true,
      runValidators: true,
    }).lean();
    if (!savedDoc) return { success: false, message: "Timetable not found for update." };
  } else {
    savedDoc = await WeeklyTimetable.findOneAndUpdate(
      { sectionId: data.sectionId },
      updatePayload,
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();
  }

  revalidatePath("/admin/timetable");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `Weekly timetable for "${data.cohortKey}" saved successfully.`,
    timetable: mapDocToWeeklyItem(savedDoc),
  };
}

export async function deleteWeeklyTimetable(
  id: string
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const deleted = await WeeklyTimetable.findByIdAndDelete(id);
  if (!deleted) return { success: false, message: "Timetable not found or already deleted." };

  revalidatePath("/admin/timetable");
  revalidatePath("/dashboard");

  return { success: true, message: "Weekly timetable deleted successfully." };
}

// ─── Override CRUD ────────────────────────────────────────────────────────────

function mapOverrideDoc(doc: any): AdminOverrideItem {
  return {
    id: doc._id.toString(),
    date: new Date(doc.date).toISOString(),
    scopeType: doc.scope?.type || "all",
    departmentId: doc.scope?.departmentId?.toString(),
    departmentName: doc.scope?.departmentName,
    sectionId: doc.scope?.sectionId?.toString(),
    cohortKey: doc.scope?.cohortKey,
    overrideType: doc.overrideType,
    description: doc.description,
    replacementClasses: (doc.replacementClasses || []).map((c: any) => ({
      _id: c._id?.toString(),
      slotIndex: c.slotIndex,
      startTime: c.startTime,
      endTime: c.endTime,
      subjectName: c.subjectName,
      subjectCode: c.subjectCode,
      facultyName: c.facultyName,
      roomNumber: c.roomNumber,
    })),
    targetSlot: doc.targetSlot,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export async function getAdminOverrides(): Promise<AdminOverrideItem[]> {
  await requireAdmin();
  await dbConnect();

  // Get overrides sorted by date descending (most recent first)
  const docs = await TimetableOverride.find().sort({ date: -1 }).lean();
  return docs.map(mapOverrideDoc);
}

export interface SaveOverrideInput {
  id?: string;
  date: string;              // ISO date string "YYYY-MM-DD"
  scopeType: OverrideScopeType;
  departmentId?: string;
  departmentName?: string;
  sectionId?: string;
  cohortKey?: string;
  overrideType: OverrideType;
  description?: string;
  replacementClasses?: OverrideClassEntry[];
  targetSlot?: { startTime: string; endTime: string };
}

export async function saveOverride(
  data: SaveOverrideInput
): Promise<{ success: boolean; message: string; override?: AdminOverrideItem }> {
  await requireAdmin();
  await dbConnect();

  if (!data.date) return { success: false, message: "Override date is required." };
  if (!data.overrideType) return { success: false, message: "Override type is required." };

  // Normalize and enforce today/future date in Asia/Kolkata (IST) before DB writes
  const normalizedDate = normalizeOverrideDate(data.date);
  if (!normalizedDate) {
    return { success: false, message: "Invalid date format." };
  }

  const todayIST = getTodayISTDate();
  if (normalizedDate < todayIST) {
    return {
      success: false,
      message: "Cannot create an override for a past date.",
    };
  }

  // Validate scope requirements
  if (data.scopeType === "department" && !data.departmentId) {
    return { success: false, message: "Department is required for department-scoped overrides." };
  }
  if (data.scopeType === "cohort" && !data.sectionId) {
    return { success: false, message: "Cohort (section) is required for cohort-scoped overrides." };
  }

  // For non-holiday types, validate replacement classes
  if (data.overrideType !== "holiday") {
    if (!data.replacementClasses || data.replacementClasses.length === 0) {
      return { success: false, message: "Replacement schedule classes are required for schedule overrides." };
    }
    for (let i = 0; i < data.replacementClasses.length; i++) {
      const c = data.replacementClasses[i];
      if (!c.subjectName?.trim() || !c.subjectCode?.trim() || !c.facultyName?.trim() || !c.roomNumber?.trim()) {
        return { success: false, message: `Class #${i + 1}: All fields are required.` };
      }
    }
  }

  // Parse normalized YYYY-MM-DD to midnight UTC (compatible with Student Dashboard queries)
  const dateObj = new Date(`${normalizedDate}T00:00:00.000Z`);

  const payload: any = {
    date: dateObj,
    scope: {
      type: data.scopeType,
      ...(data.departmentId && { departmentId: data.departmentId }),
      ...(data.departmentName && { departmentName: data.departmentName }),
      ...(data.sectionId && { sectionId: data.sectionId }),
      ...(data.cohortKey && { cohortKey: data.cohortKey }),
    },
    overrideType: data.overrideType,
    description: data.description?.trim() || undefined,
    replacementClasses: data.overrideType !== "holiday" ? data.replacementClasses : [],
    targetSlot: data.overrideType === "slot_schedule" ? data.targetSlot : undefined,
  };

  let savedDoc: any;

  if (data.id) {
    savedDoc = await TimetableOverride.findByIdAndUpdate(data.id, payload, {
      new: true,
      runValidators: true,
    }).lean();
    if (!savedDoc) return { success: false, message: "Override not found for update." };
  } else {
    savedDoc = await TimetableOverride.create(payload);
    savedDoc = savedDoc.toObject ? savedDoc.toObject() : savedDoc;
  }

  revalidatePath("/admin/timetable");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `Override for ${normalizedDate} saved successfully.`,
    override: mapOverrideDoc(savedDoc),
  };
}

export async function deleteOverride(
  id: string
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const deleted = await TimetableOverride.findByIdAndDelete(id);
  if (!deleted) return { success: false, message: "Override not found or already deleted." };

  revalidatePath("/admin/timetable");
  revalidatePath("/dashboard");

  return { success: true, message: "Override deleted successfully." };
}

// ─── Legacy Actions (kept for backward compatibility) ─────────────────────────

export interface ClassInput {
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
  startTime: string;
  endTime: string;
}

export interface SaveTimetableInput {
  id?: string;
  cohort: string;
  dayOfWeek: DayOfWeek;
  classes: ClassInput[];
}

export interface AdminTimetableItem {
  id: string;
  cohort: string;
  dayOfWeek: DayOfWeek;
  classes: {
    id: string;
    subjectName: string;
    subjectCode: string;
    facultyName: string;
    roomNumber: string;
    startTime: string;
    endTime: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export async function getAdminTimetables(): Promise<AdminTimetableItem[]> {
  await requireAdmin();
  await dbConnect();
  const timetables = await Timetable.find().sort({ cohort: 1, dayOfWeek: 1 }).lean();
  return timetables.map((item: any) => ({
    id: item._id.toString(),
    cohort: item.cohort,
    dayOfWeek: item.dayOfWeek as DayOfWeek,
    classes: (item.classes || []).map((c: any) => ({
      id: c._id ? c._id.toString() : Math.random().toString(),
      subjectName: c.subjectName,
      subjectCode: c.subjectCode,
      facultyName: c.facultyName,
      roomNumber: c.roomNumber,
      startTime: c.startTime,
      endTime: c.endTime,
    })),
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: item.updatedAt ? new Date(item.updatedAt).toISOString() : new Date().toISOString(),
  }));
}

export async function saveTimetable(
  data: SaveTimetableInput
): Promise<{ success: boolean; message: string; timetable?: AdminTimetableItem }> {
  await requireAdmin();
  await dbConnect();

  const cohort = data.cohort?.trim();
  const dayOfWeek = data.dayOfWeek;

  if (!cohort) return { success: false, message: "Cohort is required." };
  if (!dayOfWeek || !DAYS_OF_WEEK.includes(dayOfWeek)) {
    return { success: false, message: `Day must be one of: ${DAYS_OF_WEEK.join(", ")}` };
  }
  if (!Array.isArray(data.classes)) return { success: false, message: "Classes must be an array." };

  for (let i = 0; i < data.classes.length; i++) {
    const c = data.classes[i];
    if (!c.subjectName?.trim()) return { success: false, message: `Class #${i + 1}: Subject Name required.` };
    if (!c.subjectCode?.trim()) return { success: false, message: `Class #${i + 1}: Subject Code required.` };
    if (!c.facultyName?.trim()) return { success: false, message: `Class #${i + 1}: Faculty Name required.` };
    if (!c.roomNumber?.trim()) return { success: false, message: `Class #${i + 1}: Room / Lab required.` };
    if (!c.startTime?.trim() || !c.endTime?.trim()) return { success: false, message: `Class #${i + 1}: Time required.` };
  }

  const cleanedClasses = data.classes.map((c) => ({
    subjectName: c.subjectName.trim(),
    subjectCode: c.subjectCode.trim().toUpperCase(),
    facultyName: c.facultyName.trim(),
    roomNumber: c.roomNumber.trim(),
    startTime: c.startTime.trim(),
    endTime: c.endTime.trim(),
  }));

  let savedDoc: any;

  if (data.id) {
    savedDoc = await Timetable.findByIdAndUpdate(
      data.id,
      { cohort, dayOfWeek, classes: cleanedClasses },
      { new: true, runValidators: true }
    ).lean();
    if (!savedDoc) return { success: false, message: "Timetable not found for update." };
  } else {
    savedDoc = await Timetable.findOneAndUpdate(
      { cohort: { $regex: new RegExp(`^${cohort}$`, "i") }, dayOfWeek },
      { cohort, dayOfWeek, classes: cleanedClasses },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();
  }

  revalidatePath("/admin/timetable");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `Timetable for ${cohort} on ${dayOfWeek} saved successfully.`,
    timetable: {
      id: savedDoc._id.toString(),
      cohort: savedDoc.cohort,
      dayOfWeek: savedDoc.dayOfWeek as DayOfWeek,
      classes: (savedDoc.classes || []).map((c: any) => ({
        id: c._id ? c._id.toString() : Math.random().toString(),
        subjectName: c.subjectName,
        subjectCode: c.subjectCode,
        facultyName: c.facultyName,
        roomNumber: c.roomNumber,
        startTime: c.startTime,
        endTime: c.endTime,
      })),
      createdAt: savedDoc.createdAt ? new Date(savedDoc.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: savedDoc.updatedAt ? new Date(savedDoc.updatedAt).toISOString() : new Date().toISOString(),
    },
  };
}

export async function deleteTimetable(
  id: string
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();
  const deleted = await Timetable.findByIdAndDelete(id);
  if (!deleted) return { success: false, message: "Timetable not found or already deleted." };
  revalidatePath("/admin/timetable");
  revalidatePath("/dashboard");
  return { success: true, message: "Timetable schedule deleted successfully." };
}

export async function getAdminCohortSuggestions(): Promise<string[]> {
  await requireAdmin();
  await dbConnect();
  const existing = await Timetable.distinct("cohort");
  return Array.from(new Set(existing.filter(Boolean))).sort();
}
