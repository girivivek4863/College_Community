"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";
import {
  AcademicTreeDepartment,
  CourseItem,
  DepartmentItem,
  SectionItem,
  SemesterItem,
} from "@/types/academic";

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

// ─── Admin Read Tree ──────────────────────────────────────────────────────────

/**
 * Fetch the complete academic structure as a nested tree for the admin manager.
 */
export async function getAcademicStructureTree(): Promise<AcademicTreeDepartment[]> {
  await requireAdmin();
  await dbConnect();

  const [departments, courses, semesters, sections] = await Promise.all([
    Department.find().sort({ name: 1 }).lean(),
    Course.find().sort({ name: 1 }).lean(),
    Semester.find().sort({ number: 1, name: 1 }).lean(),
    Section.find().sort({ name: 1 }).lean(),
  ]);

  // Group sections by semesterId
  const sectionsBySemester = new Map<string, { id: string; name: string }[]>();
  for (const sec of sections) {
    const semId = sec.semesterId ? sec.semesterId.toString() : "";
    if (!sectionsBySemester.has(semId)) {
      sectionsBySemester.set(semId, []);
    }
    sectionsBySemester.get(semId)!.push({
      id: sec._id.toString(),
      name: sec.name,
    });
  }

  // Group semesters by courseId
  const semestersByCourse = new Map<
    string,
    { id: string; name: string; number?: number; sections: { id: string; name: string }[] }[]
  >();
  for (const sem of semesters) {
    const cId = sem.courseId ? sem.courseId.toString() : "";
    if (!semestersByCourse.has(cId)) {
      semestersByCourse.set(cId, []);
    }
    const semId = sem._id.toString();
    semestersByCourse.get(cId)!.push({
      id: semId,
      name: sem.name || `Semester ${sem.number || 1}`,
      number: sem.number,
      sections: sectionsBySemester.get(semId) || [],
    });
  }

  // Group courses by departmentId
  const coursesByDept = new Map<
    string,
    {
      id: string;
      name: string;
      semesters: {
        id: string;
        name: string;
        number?: number;
        sections: { id: string; name: string }[];
      }[];
    }[]
  >();
  for (const crs of courses) {
    const deptId = crs.departmentId ? crs.departmentId.toString() : "";
    if (!coursesByDept.has(deptId)) {
      coursesByDept.set(deptId, []);
    }
    const courseId = crs._id.toString();
    coursesByDept.get(deptId)!.push({
      id: courseId,
      name: crs.name,
      semesters: semestersByCourse.get(courseId) || [],
    });
  }

  // Build root tree
  const tree: AcademicTreeDepartment[] = departments.map((d: any) => {
    const deptId = d._id.toString();
    return {
      id: deptId,
      name: d.name,
      courses: coursesByDept.get(deptId) || [],
    };
  });

  return tree;
}

// ─── Level 1: Department Actions ──────────────────────────────────────────────

export async function addDepartment(name: string): Promise<{ success: boolean; message: string; id?: string }> {
  await requireAdmin();
  const trimmed = name?.trim();
  if (!trimmed) {
    return { success: false, message: "Department name is required." };
  }

  await dbConnect();
  const existing = await Department.findOne({
    name: { $regex: new RegExp(`^${trimmed}$`, "i") },
  });
  if (existing) {
    return { success: false, message: `Department '${trimmed}' already exists.` };
  }

  const dept = await Department.create({ name: trimmed });
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");

  return { success: true, message: "Department created successfully.", id: dept._id.toString() };
}

export async function editDepartment(id: string, name: string): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  const trimmed = name?.trim();
  if (!trimmed) {
    return { success: false, message: "Department name is required." };
  }

  await dbConnect();
  const dept = await Department.findByIdAndUpdate(id, { name: trimmed }, { new: true });
  if (!dept) {
    return { success: false, message: "Department not found." };
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");
  return { success: true, message: "Department updated successfully." };
}

export async function deleteDepartment(id: string): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const dept = await Department.findById(id);
  if (!dept) {
    return { success: false, message: "Department not found." };
  }

  // Cascading delete: Find all courses under this department
  const courses = await Course.find({ departmentId: id }).select("_id").lean();
  const courseIds = courses.map((c: any) => c._id);

  if (courseIds.length > 0) {
    // Find all semesters under these courses
    const semesters = await Semester.find({ courseId: { $in: courseIds } }).select("_id").lean();
    const semesterIds = semesters.map((s: any) => s._id);

    if (semesterIds.length > 0) {
      // Delete all sections under these semesters
      await Section.deleteMany({ semesterId: { $in: semesterIds } });
      // Delete all semesters
      await Semester.deleteMany({ _id: { $in: semesterIds } });
    }

    // Delete all courses
    await Course.deleteMany({ _id: { $in: courseIds } });
  }

  // Delete the department itself
  await Department.findByIdAndDelete(id);

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");
  return { success: true, message: "Department and all associated branches, semesters, and sections deleted." };
}

// ─── Level 2: Course / Branch Actions ─────────────────────────────────────────

export async function addCourse(
  departmentId: string,
  name: string
): Promise<{ success: boolean; message: string; id?: string }> {
  await requireAdmin();
  const trimmed = name?.trim();
  if (!trimmed) {
    return { success: false, message: "Course / Branch name is required." };
  }
  if (!departmentId) {
    return { success: false, message: "Department ID is required." };
  }

  await dbConnect();
  const dept = await Department.findById(departmentId);
  if (!dept) {
    return { success: false, message: "Target department does not exist." };
  }

  const existing = await Course.findOne({
    departmentId,
    name: { $regex: new RegExp(`^${trimmed}$`, "i") },
  });
  if (existing) {
    return { success: false, message: `Course '${trimmed}' already exists in this department.` };
  }

  const course = await Course.create({ departmentId, name: trimmed });
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");

  return { success: true, message: "Course / Branch added successfully.", id: course._id.toString() };
}

export async function editCourse(id: string, name: string): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  const trimmed = name?.trim();
  if (!trimmed) {
    return { success: false, message: "Course name is required." };
  }

  await dbConnect();
  const course = await Course.findByIdAndUpdate(id, { name: trimmed }, { new: true });
  if (!course) {
    return { success: false, message: "Course not found." };
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");
  return { success: true, message: "Course updated successfully." };
}

export async function deleteCourse(id: string): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const course = await Course.findById(id);
  if (!course) {
    return { success: false, message: "Course not found." };
  }

  // Cascading delete: Find all semesters under this course
  const semesters = await Semester.find({ courseId: id }).select("_id").lean();
  const semesterIds = semesters.map((s: any) => s._id);

  if (semesterIds.length > 0) {
    // Delete all sections under these semesters
    await Section.deleteMany({ semesterId: { $in: semesterIds } });
    // Delete all semesters
    await Semester.deleteMany({ _id: { $in: semesterIds } });
  }

  // Delete the course
  await Course.findByIdAndDelete(id);

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");
  return { success: true, message: "Course and its associated semesters and sections deleted." };
}

// ─── Level 3: Semester Actions ────────────────────────────────────────────────

export async function addSemester(
  courseId: string,
  name: string
): Promise<{ success: boolean; message: string; id?: string }> {
  await requireAdmin();
  const trimmed = name?.trim();
  if (!trimmed) {
    return { success: false, message: "Semester name is required." };
  }
  if (!courseId) {
    return { success: false, message: "Course ID is required." };
  }

  await dbConnect();
  const course = await Course.findById(courseId);
  if (!course) {
    return { success: false, message: "Target course does not exist." };
  }

  // Parse numeric semester if present (e.g. "Semester 5" -> 5)
  const numMatch = trimmed.match(/\d+/);
  const number = numMatch ? parseInt(numMatch[0], 10) : undefined;

  const existing = await Semester.findOne({
    courseId,
    name: { $regex: new RegExp(`^${trimmed}$`, "i") },
  });
  if (existing) {
    return { success: false, message: `Semester '${trimmed}' already exists for this course.` };
  }

  const semester = await Semester.create({
    courseId,
    name: trimmed,
    number,
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");

  return { success: true, message: "Semester added successfully.", id: semester._id.toString() };
}

export async function editSemester(id: string, name: string): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  const trimmed = name?.trim();
  if (!trimmed) {
    return { success: false, message: "Semester name is required." };
  }

  await dbConnect();
  const numMatch = trimmed.match(/\d+/);
  const number = numMatch ? parseInt(numMatch[0], 10) : undefined;

  const semester = await Semester.findByIdAndUpdate(
    id,
    { name: trimmed, number },
    { new: true }
  );
  if (!semester) {
    return { success: false, message: "Semester not found." };
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");
  return { success: true, message: "Semester updated successfully." };
}

export async function deleteSemester(id: string): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const semester = await Semester.findById(id);
  if (!semester) {
    return { success: false, message: "Semester not found." };
  }

  // Cascading delete: Delete all sections under this semester
  await Section.deleteMany({ semesterId: id });
  await Semester.findByIdAndDelete(id);

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");
  return { success: true, message: "Semester and all associated sections deleted." };
}

// ─── Level 4: Section Actions ─────────────────────────────────────────────────

export async function addSection(
  semesterId: string,
  name: string
): Promise<{ success: boolean; message: string; id?: string }> {
  await requireAdmin();
  const trimmed = name?.trim();
  if (!trimmed) {
    return { success: false, message: "Section name is required." };
  }
  if (!semesterId) {
    return { success: false, message: "Semester ID is required." };
  }

  await dbConnect();
  const semester = await Semester.findById(semesterId);
  if (!semester) {
    return { success: false, message: "Target semester does not exist." };
  }

  const existing = await Section.findOne({
    semesterId,
    name: { $regex: new RegExp(`^${trimmed}$`, "i") },
  });
  if (existing) {
    return { success: false, message: `Section '${trimmed}' already exists in this semester.` };
  }

  const section = await Section.create({
    semesterId,
    name: trimmed,
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");

  return { success: true, message: "Section added successfully.", id: section._id.toString() };
}

export async function editSection(id: string, name: string): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  const trimmed = name?.trim();
  if (!trimmed) {
    return { success: false, message: "Section name is required." };
  }

  await dbConnect();
  const section = await Section.findByIdAndUpdate(id, { name: trimmed }, { new: true });
  if (!section) {
    return { success: false, message: "Section not found." };
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");
  return { success: true, message: "Section updated successfully." };
}

export async function deleteSection(id: string): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const section = await Section.findByIdAndDelete(id);
  if (!section) {
    return { success: false, message: "Section not found." };
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/academic");
  revalidatePath("/onboarding");
  return { success: true, message: "Section deleted successfully." };
}

// ─── Public / Student Cascading Fetchers ──────────────────────────────────────

export async function getPublicDepartments(): Promise<DepartmentItem[]> {
  await dbConnect();
  const departments = await Department.find().sort({ name: 1 }).lean();
  return departments.map((d: any) => ({
    id: d._id.toString(),
    name: d.name,
  }));
}

export async function getPublicCourses(departmentId: string): Promise<CourseItem[]> {
  if (!departmentId) return [];
  await dbConnect();
  const courses = await Course.find({ departmentId }).sort({ name: 1 }).lean();
  return courses.map((c: any) => ({
    id: c._id.toString(),
    name: c.name,
    departmentId: c.departmentId.toString(),
  }));
}

export async function getPublicSemesters(courseId: string): Promise<SemesterItem[]> {
  if (!courseId) return [];
  await dbConnect();
  const semesters = await Semester.find({ courseId }).sort({ number: 1, name: 1 }).lean();
  return semesters.map((s: any) => ({
    id: s._id.toString(),
    name: s.name || `Semester ${s.number || 1}`,
    number: s.number,
    courseId: s.courseId.toString(),
  }));
}

export async function getPublicSections(semesterId: string): Promise<SectionItem[]> {
  if (!semesterId) return [];
  await dbConnect();
  const sections = await Section.find({ semesterId }).sort({ name: 1 }).lean();
  return sections.map((sec: any) => ({
    id: sec._id.toString(),
    name: sec.name,
    semesterId: sec.semesterId.toString(),
  }));
}

