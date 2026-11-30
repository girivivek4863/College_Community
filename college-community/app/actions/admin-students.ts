"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import "@/models/Department";
import "@/models/Course";
import "@/models/Semester";
import "@/models/Section";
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
