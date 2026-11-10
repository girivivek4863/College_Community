"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Timetable from "@/models/Timetable";
import { DayOfWeek, DAYS_OF_WEEK } from "@/types/timetable";
import Department from "@/models/Department";
import Semester from "@/models/Semester";
import Section from "@/models/Section";

// ─── Security Check Helper ────────────────────────────────────────────────────

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;

  if (!token) {
    throw new Error("Unauthorized: Admin authentication required.");
  }

  try {
    const payload = await verifyAdminJwt(token);
    return payload;
  } catch {
    throw new Error("Unauthorized: Invalid or expired admin session.");
  }
}

// ─── Types & Interfaces ───────────────────────────────────────────────────────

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

// ─── Admin CRUD Server Actions ────────────────────────────────────────────────

/**
 * Fetch all timetable documents for the admin panel, sorted by cohort and day.
 */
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

/**
 * Create or update a timetable schedule for a specific cohort on a given day of the week.
 */
export async function saveTimetable(
  data: SaveTimetableInput
): Promise<{ success: boolean; message: string; timetable?: AdminTimetableItem }> {
  await requireAdmin();
  await dbConnect();

  const cohort = data.cohort?.trim();
  const dayOfWeek = data.dayOfWeek;

  if (!cohort) {
    return { success: false, message: "Cohort is required (e.g. 'CSE Sem 5 Section A')." };
  }

  if (!dayOfWeek || !DAYS_OF_WEEK.includes(dayOfWeek)) {
    return {
      success: false,
      message: `Day of the week must be one of: ${DAYS_OF_WEEK.join(", ")}`,
    };
  }

  if (!Array.isArray(data.classes)) {
    return { success: false, message: "Classes must be provided as an array." };
  }

  // Validate each class row
  for (let i = 0; i < data.classes.length; i++) {
    const c = data.classes[i];
    if (!c.subjectName?.trim()) {
      return { success: false, message: `Class #${i + 1}: Subject Name is required.` };
    }
    if (!c.subjectCode?.trim()) {
      return { success: false, message: `Class #${i + 1}: Subject Code is required.` };
    }
    if (!c.facultyName?.trim()) {
      return { success: false, message: `Class #${i + 1}: Faculty Name is required.` };
    }
    if (!c.roomNumber?.trim()) {
      return { success: false, message: `Class #${i + 1}: Room / Lab number is required.` };
    }
    if (!c.startTime?.trim() || !c.endTime?.trim()) {
      return { success: false, message: `Class #${i + 1}: Start time and End time are required.` };
    }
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
    // Updating existing by ID
    savedDoc = await Timetable.findByIdAndUpdate(
      data.id,
      {
        cohort,
        dayOfWeek,
        classes: cleanedClasses,
      },
      { new: true, runValidators: true }
    ).lean();

    if (!savedDoc) {
      return { success: false, message: "Timetable schedule not found for update." };
    }
  } else {
    // Upsert by cohort and dayOfWeek so duplicates are cleanly replaced
    savedDoc = await Timetable.findOneAndUpdate(
      { cohort: { $regex: new RegExp(`^${cohort}$`, "i") }, dayOfWeek },
      {
        cohort,
        dayOfWeek,
        classes: cleanedClasses,
      },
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

/**
 * Delete a timetable schedule by ID.
 */
export async function deleteTimetable(
  id: string
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const deleted = await Timetable.findByIdAndDelete(id);

  if (!deleted) {
    return { success: false, message: "Timetable schedule not found or already deleted." };
  }

  revalidatePath("/admin/timetable");
  revalidatePath("/dashboard");

  return { success: true, message: "Timetable schedule deleted successfully." };
}

/**
 * Suggest known cohort names from existing Departments, Semesters, Sections,
 * and existing Timetables to make timetable creation effortless for admins.
 */
export async function getAdminCohortSuggestions(): Promise<string[]> {
  await requireAdmin();
  await dbConnect();

  const cohortSet = new Set<string>();

  // 1. Existing cohorts from Timetable
  const existingTimetables = await Timetable.distinct("cohort");
  existingTimetables.forEach((c: string) => {
    if (c) cohortSet.add(c);
  });

  // 2. Fetch departments and sections to synthesize common university cohort tags
  try {
    const departments = await Department.find().lean();
    const semesters = await Semester.find().populate("courseId").lean();
    const sections = await Section.find().populate("semesterId").lean();

    departments.forEach((d: any) => {
      if (d.name) {
        cohortSet.add(d.name);
        const acronym = d.name
          .split(" ")
          .filter((w: string) => w.length > 0 && !["and", "&", "of"].includes(w.toLowerCase()))
          .map((w: string) => w[0].toUpperCase())
          .join("");
        if (acronym.length >= 2) {
          cohortSet.add(`${acronym} Sem 1 Section A`);
          cohortSet.add(`${acronym} Sem 3 Section A`);
          cohortSet.add(`${acronym} Sem 5 Section A`);
        }
      }
    });

    sections.forEach((sec: any) => {
      const sem = sec.semesterId;
      if (sem && sem.number) {
        cohortSet.add(`Semester ${sem.number} Section ${sec.name}`);
      }
    });
  } catch (err) {
    console.warn("Cohort suggestion synthesis encountered non-blocking warning:", err);
  }

  return Array.from(cohortSet).sort();
}
