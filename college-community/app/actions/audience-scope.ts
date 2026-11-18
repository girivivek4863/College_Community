"use server";

import { cookies } from "next/headers";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";
import type {
  AcademicDeptOption,
  AcademicCourseOption,
  AcademicSemesterOption,
  AcademicSectionOption,
} from "@/types/audience";

// Re-export type for convenience
export type { ScopeFormValues } from "@/lib/audience";

// ─── Security Check ───────────────────────────────────────────────────────────

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  if (!token) throw new Error("Unauthorized");
  try {
    return await verifyAdminJwt(token);
  } catch {
    throw new Error("Unauthorized: Invalid or expired admin session.");
  }
}

// ─── Fetch Academic Structure for the Cascading Selector ──────────────────────

/**
 * Returns the full academic tree (Dept → Course → Semester → Section)
 * for use by the CascadingScopeSelector UI component.
 * Requires admin authentication.
 */
export async function getAcademicScopeOptions(): Promise<AcademicDeptOption[]> {
  await requireAdmin();
  await dbConnect();

  const [departments, courses, semesters, sections] = await Promise.all([
    Department.find().sort({ name: 1 }).lean(),
    Course.find().sort({ name: 1 }).lean(),
    Semester.find().sort({ number: 1, name: 1 }).lean(),
    Section.find().sort({ name: 1 }).lean(),
  ]);

  // Map sections by semesterId
  const sectionsBySem = new Map<string, AcademicSectionOption[]>();
  for (const sec of sections as any[]) {
    const semId = sec.semesterId?.toString() || "";
    if (!sectionsBySem.has(semId)) sectionsBySem.set(semId, []);
    sectionsBySem.get(semId)!.push({ id: sec._id.toString(), name: sec.name, semesterId: semId });
  }

  // Map semesters by courseId
  const semsByCourse = new Map<string, AcademicSemesterOption[]>();
  for (const sem of semesters as any[]) {
    const cId = sem.courseId?.toString() || "";
    if (!semsByCourse.has(cId)) semsByCourse.set(cId, []);
    const semId = sem._id.toString();
    semsByCourse.get(cId)!.push({
      id: semId,
      name: sem.name || `Semester ${sem.number || 1}`,
      courseId: cId,
      sections: sectionsBySem.get(semId) || [],
    });
  }

  // Map courses by departmentId
  const coursesByDept = new Map<string, AcademicCourseOption[]>();
  for (const crs of courses as any[]) {
    const dId = crs.departmentId?.toString() || "";
    if (!coursesByDept.has(dId)) coursesByDept.set(dId, []);
    const cId = crs._id.toString();
    coursesByDept.get(dId)!.push({
      id: cId,
      name: crs.name,
      departmentId: dId,
      semesters: semsByCourse.get(cId) || [],
    });
  }

  // Build root tree
  return (departments as any[]).map((d) => {
    const dId = d._id.toString();
    return {
      id: dId,
      name: d.name,
      courses: coursesByDept.get(dId) || [],
    };
  });
}
