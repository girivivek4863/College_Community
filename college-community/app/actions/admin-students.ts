"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";
import {
  resolveVerificationStatus,
  STUDENT_VERIFICATION_STATUSES,
  type StudentVerificationStatus,
} from "@/lib/student-verification";

// ─── Admin Authentication Guard ───────────────────────────────────────────────

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;

  if (!token) {
    throw new Error("Unauthorized: Admin authentication required.");
  }

  try {
    return await verifyAdminJwt(token);
  } catch {
    throw new Error("Unauthorized: Invalid or expired admin session.");
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StudentVerificationStats {
  total: number;
  verified: number;
  unverified: number;
  blocked: number;
}

export interface StudentFilterInput {
  departmentId?: string;
  courseId?: string;
  semesterId?: string;
  sectionId?: string;
  status?: StudentVerificationStatus | "all";
  search?: string;
}

export interface AdminStudentItem {
  id: string;
  clerkId: string;
  avatar: string;
  name: string;
  email: string;
  personalEmail: string;
  officialEmail: string;
  mobile: string;
  studentId: string;
  rollNumber: string;
  universityRollNo: string;
  classRollNo: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  idCardUrl: string;
  idCardBackUrl: string;
  verificationStatus: StudentVerificationStatus;
  isVerified: boolean;
  department: { id: string; name: string } | null;
  course: { id: string; name: string } | null;
  semester: { id: string; name: string; number?: number } | null;
  section: { id: string; name: string } | null;
  branch: string;
  yearOrSemester: string;
  createdAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toIdValues(id: string): (string | mongoose.Types.ObjectId)[] {
  const trimmed = id.trim();
  if (!trimmed) return [];
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return [trimmed, new mongoose.Types.ObjectId(trimmed)];
  }
  return [trimmed];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface PopulatedRef {
  _id?: mongoose.Types.ObjectId;
  name?: string;
  number?: number;
}

function mapStudentDoc(doc: Record<string, unknown>): AdminStudentItem {
  const status = resolveVerificationStatus({
    verificationStatus: doc.verificationStatus as string | undefined,
    isVerified: doc.isVerified as boolean | undefined,
  });

  const dept = doc.departmentId as PopulatedRef | mongoose.Types.ObjectId | undefined;
  const crs = doc.courseId as PopulatedRef | mongoose.Types.ObjectId | undefined;
  const sem = doc.semesterId as PopulatedRef | mongoose.Types.ObjectId | undefined;
  const sec = doc.sectionId as PopulatedRef | mongoose.Types.ObjectId | undefined;

  const extractPopulated = (
    ref: unknown
  ): { id: string; name: string; number?: number } | null => {
    if (!ref || typeof ref !== "object" || ref instanceof mongoose.Types.ObjectId) {
      return null;
    }
    const obj = ref as PopulatedRef;
    if (!obj._id) return null;
    return {
      id: obj._id.toString(),
      name: obj.name || "",
      ...(typeof obj.number === "number" ? { number: obj.number } : {}),
    };
  };

  const deptMapped = extractPopulated(dept);
  const crsMapped = extractPopulated(crs);
  const semMapped = extractPopulated(sem);
  const secMapped = extractPopulated(sec);

  const rollNo = (doc.universityRollNo as string) || (doc.rollNumber as string) || "";

  return {
    id: String(doc._id),
    clerkId: (doc.clerkId as string) || "",
    avatar: (doc.avatar as string) || "",
    name: (doc.name as string) || "Student",
    email: (doc.email as string) || "",
    personalEmail: (doc.personalEmail as string) || "",
    officialEmail: (doc.officialEmail as string) || (doc.email as string) || "",
    mobile: (doc.mobileNumber as string) || "",
    studentId: (doc.studentId as string) || (doc.rollNumber as string) || "",
    rollNumber: rollNo,
    universityRollNo: rollNo,
    classRollNo: (doc.classRollNo as string) || "",
    dateOfBirth: (doc.dob as string) || "",
    gender: (doc.gender as string) || "",
    bloodGroup: (doc.bloodGroup as string) || "",
    idCardUrl: (doc.idCardUrl as string) || "",
    idCardBackUrl: (doc.idCardBackUrl as string) || "",
    verificationStatus: status,
    isVerified: status === "verified",
    department: deptMapped ? { id: deptMapped.id, name: deptMapped.name } : null,
    course: crsMapped ? { id: crsMapped.id, name: crsMapped.name } : null,
    semester: semMapped
      ? {
          id: semMapped.id,
          name: semMapped.name || `Semester ${semMapped.number || 1}`,
          number: semMapped.number,
        }
      : null,
    section: secMapped ? { id: secMapped.id, name: secMapped.name } : null,
    branch: (doc.branch as string) || "",
    yearOrSemester: (doc.yearOrSemester as string) || "",
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
  };
}

async function computeVerificationStats(): Promise<StudentVerificationStats> {
  const docs = await Student.find()
    .select("verificationStatus isVerified")
    .lean();

  let verified = 0;
  let unverified = 0;
  let blocked = 0;

  for (const doc of docs) {
    const status = resolveVerificationStatus(doc);
    if (status === "verified") verified++;
    else if (status === "blocked") blocked++;
    else unverified++;
  }

  return {
    total: docs.length,
    verified,
    unverified,
    blocked,
  };
}

// ─── Protected Server Actions ─────────────────────────────────────────────────

/**
 * Returns total student counts grouped by verification status across the entire collection.
 */
export async function getStudentVerificationStats(): Promise<StudentVerificationStats> {
  await requireAdmin();
  await dbConnect();
  return computeVerificationStats();
}

/**
 * Queries students filtered by academic hierarchy, verification status, and optional search term.
 */
export async function getFilteredStudents(
  filters?: StudentFilterInput
): Promise<AdminStudentItem[]> {
  await requireAdmin();
  await dbConnect();

  const andConditions: Record<string, unknown>[] = [];

  if (filters?.departmentId?.trim()) {
    const values = toIdValues(filters.departmentId);
    if (values.length > 0) {
      andConditions.push({ departmentId: { $in: values } });
    }
  }

  if (filters?.courseId?.trim()) {
    const values = toIdValues(filters.courseId);
    if (values.length > 0) {
      andConditions.push({ courseId: { $in: values } });
    }
  }

  if (filters?.semesterId?.trim()) {
    const values = toIdValues(filters.semesterId);
    if (values.length > 0) {
      andConditions.push({ semesterId: { $in: values } });
    }
  }

  if (filters?.sectionId?.trim()) {
    const values = toIdValues(filters.sectionId);
    if (values.length > 0) {
      andConditions.push({ sectionId: { $in: values } });
    }
  }

  if (filters?.status && filters.status !== "all") {
    if (filters.status === "blocked") {
      andConditions.push({ verificationStatus: "blocked" });
    } else if (filters.status === "verified") {
      andConditions.push({
        $or: [
          { verificationStatus: "verified" },
          { verificationStatus: { $exists: false }, isVerified: true },
          { verificationStatus: null, isVerified: true },
        ],
      });
    } else if (filters.status === "unverified") {
      andConditions.push({
        $or: [
          { verificationStatus: "unverified" },
          { verificationStatus: { $exists: false }, isVerified: { $ne: true } },
          { verificationStatus: null, isVerified: { $ne: true } },
        ],
      });
    }
  }

  if (filters?.search?.trim()) {
    const regex = new RegExp(escapeRegex(filters.search.trim()), "i");
    andConditions.push({
      $or: [
        { name: regex },
        { email: regex },
        { officialEmail: regex },
        { personalEmail: regex },
        { rollNumber: regex },
        { universityRollNo: regex },
        { studentId: regex },
      ],
    });
  }

  const query = andConditions.length > 0 ? { $and: andConditions } : {};

  const docs = await Student.find(query)
    .populate("departmentId", "name")
    .populate("courseId", "name")
    .populate("semesterId", "name number")
    .populate("sectionId", "name")
    .sort({ createdAt: -1 })
    .lean();

  return docs.map((doc) => mapStudentDoc(doc as unknown as Record<string, unknown>));
}

/**
 * Updates a student's verificationStatus (and syncs isVerified) in MongoDB.
 */
export async function updateStudentVerificationStatus({
  studentId,
  status,
}: {
  studentId: string;
  status: StudentVerificationStatus;
}): Promise<{
  success: boolean;
  message: string;
  student?: AdminStudentItem;
  stats?: StudentVerificationStats;
}> {
  await requireAdmin();

  if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) {
    return { success: false, message: "Invalid student ID." };
  }

  if (!STUDENT_VERIFICATION_STATUSES.includes(status)) {
    return { success: false, message: "Invalid verification status." };
  }

  try {
    await dbConnect();

    const updated = await Student.findByIdAndUpdate(
      studentId,
      {
        $set: {
          verificationStatus: status,
          isVerified: status === "verified",
        },
      },
      { new: true }
    )
      .populate("departmentId", "name")
      .populate("courseId", "name")
      .populate("semesterId", "name number")
      .populate("sectionId", "name")
      .lean();

    if (!updated) {
      return { success: false, message: "Student record not found." };
    }

    const stats = await computeVerificationStats();

    revalidatePath("/admin/dashboard");
    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard", "layout");

    const statusLabel =
      status === "verified" ? "Verified" : status === "blocked" ? "Blocked" : "Unverified";

    return {
      success: true,
      message: `${(updated as { name?: string }).name || "Student"} marked as ${statusLabel}.`,
      student: mapStudentDoc(updated as unknown as Record<string, unknown>),
      stats,
    };
  } catch (error) {
    console.error("[Admin Students] Failed to update verification status:", error);
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update student verification status.",
    };
  }
}

export interface AdminUpdateStudentDetailsInput {
  id: string;
  name: string;
  universityRollNo: string;
  studentId?: string;
  classRollNo?: string;
  departmentId?: string;
  courseId?: string;
  semesterId?: string;
  sectionId?: string;
  mobile?: string;
  officialEmail?: string;
  personalEmail?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
}

function getMongoErrorCode(err: unknown): number | undefined {
  if (typeof err !== "object" || err === null) return undefined;
  const obj = err as { code?: unknown; cause?: { code?: unknown } };
  if (typeof obj.code === "number") return obj.code;
  if (typeof obj.cause?.code === "number") return obj.cause.code;
  return undefined;
}

/**
 * Allows an authenticated admin to edit a student's profile & academic details
 * directly from the Student Review Modal.
 */
export async function updateStudentDetailsByAdmin(
  input: AdminUpdateStudentDetailsInput
): Promise<{
  success: boolean;
  message: string;
  student?: AdminStudentItem;
}> {
  await requireAdmin();

  const { id } = input;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid student record ID." };
  }

  const trimmedName = (input.name || "").trim();
  if (!trimmedName) {
    return { success: false, message: "Student full name is required." };
  }

  const trimmedRollNo = (input.universityRollNo || "").trim();
  if (!trimmedRollNo) {
    return { success: false, message: "University Roll No is required." };
  }

  const nameParts = trimmedName.split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ");

  const deptId = (input.departmentId || "").trim();
  const courseId = (input.courseId || "").trim();
  const semId = (input.semesterId || "").trim();
  const secId = (input.sectionId || "").trim();

  if (deptId && !mongoose.Types.ObjectId.isValid(deptId)) {
    return { success: false, message: "Invalid department selection." };
  }
  if (courseId && !mongoose.Types.ObjectId.isValid(courseId)) {
    return { success: false, message: "Invalid course selection." };
  }
  if (semId && !mongoose.Types.ObjectId.isValid(semId)) {
    return { success: false, message: "Invalid semester selection." };
  }
  if (secId && !mongoose.Types.ObjectId.isValid(secId)) {
    return { success: false, message: "Invalid section selection." };
  }

  try {
    await dbConnect();

    const setFields: Record<string, unknown> = {
      name: trimmedName,
      firstName,
      lastName,
      universityRollNo: trimmedRollNo,
      rollNumber: trimmedRollNo,
      studentId: (input.studentId || "").trim(),
      classRollNo: (input.classRollNo || "").trim(),
      mobileNumber: (input.mobile || "").trim(),
      officialEmail: (input.officialEmail || "").trim(),
      personalEmail: (input.personalEmail || "").trim(),
      dob: (input.dateOfBirth || "").trim(),
      gender: (input.gender || "").trim(),
      bloodGroup: (input.bloodGroup || "").trim(),
    };
    const unsetFields: Record<string, 1> = {};

    let deptDoc: { _id: mongoose.Types.ObjectId; name?: string } | null = null;
    if (deptId) {
      deptDoc = (await Department.findById(deptId).select("name").lean()) as {
        _id: mongoose.Types.ObjectId;
        name?: string;
      } | null;
      if (!deptDoc) {
        return { success: false, message: "Selected department does not exist." };
      }
      setFields.departmentId = deptDoc._id;
    } else {
      unsetFields.departmentId = 1;
    }

    let courseDoc: {
      _id: mongoose.Types.ObjectId;
      name?: string;
      departmentId?: mongoose.Types.ObjectId;
    } | null = null;
    if (courseId) {
      courseDoc = (await Course.findById(courseId).select("name departmentId").lean()) as {
        _id: mongoose.Types.ObjectId;
        name?: string;
        departmentId?: mongoose.Types.ObjectId;
      } | null;
      if (!courseDoc) {
        return { success: false, message: "Selected course does not exist." };
      }
      if (deptDoc && courseDoc.departmentId && !courseDoc.departmentId.equals(deptDoc._id)) {
        return {
          success: false,
          message: "Selected course does not belong to the selected department.",
        };
      }
      setFields.courseId = courseDoc._id;
      setFields.branch = courseDoc.name || deptDoc?.name || "";
    } else {
      unsetFields.courseId = 1;
      setFields.branch = deptDoc?.name || "";
    }

    let semDoc: {
      _id: mongoose.Types.ObjectId;
      name?: string;
      number?: number;
      courseId?: mongoose.Types.ObjectId;
    } | null = null;
    if (semId) {
      semDoc = (await Semester.findById(semId).select("name number courseId").lean()) as {
        _id: mongoose.Types.ObjectId;
        name?: string;
        number?: number;
        courseId?: mongoose.Types.ObjectId;
      } | null;
      if (!semDoc) {
        return { success: false, message: "Selected semester does not exist." };
      }
      if (courseDoc && semDoc.courseId && !semDoc.courseId.equals(courseDoc._id)) {
        return {
          success: false,
          message: "Selected semester does not belong to the selected course.",
        };
      }
      setFields.semesterId = semDoc._id;
      setFields.yearOrSemester = semDoc.name || `Semester ${semDoc.number || 1}`;
    } else {
      unsetFields.semesterId = 1;
      setFields.yearOrSemester = "";
    }

    if (secId) {
      const secDoc = (await Section.findById(secId).select("name semesterId").lean()) as {
        _id: mongoose.Types.ObjectId;
        name?: string;
        semesterId?: mongoose.Types.ObjectId;
      } | null;
      if (!secDoc) {
        return { success: false, message: "Selected section does not exist." };
      }
      if (semDoc && secDoc.semesterId && !secDoc.semesterId.equals(semDoc._id)) {
        return {
          success: false,
          message: "Selected section does not belong to the selected semester.",
        };
      }
      setFields.sectionId = secDoc._id;
    } else {
      unsetFields.sectionId = 1;
    }

    const updateQuery: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) {
      updateQuery.$unset = unsetFields;
    }

    const updated = await Student.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true,
    })
      .populate("departmentId", "name")
      .populate("courseId", "name")
      .populate("semesterId", "name number")
      .populate("sectionId", "name")
      .lean();

    if (!updated) {
      return { success: false, message: "Student record not found." };
    }

    revalidatePath("/admin/dashboard");
    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard", "layout");

    return {
      success: true,
      message: `${trimmedName}'s details have been updated.`,
      student: mapStudentDoc(updated as unknown as Record<string, unknown>),
    };
  } catch (error) {
    console.error("[Admin Students] Failed to update student details:", error);
    if (getMongoErrorCode(error) === 11000) {
      return {
        success: false,
        message: "Duplicate conflict: another student already uses this University Roll No or Email.",
      };
    }
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to update student details.",
    };
  }
}
