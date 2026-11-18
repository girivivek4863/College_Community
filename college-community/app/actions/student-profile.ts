"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";
import { uploadToCloudinary } from "@/lib/cloudinary";

export interface StudentProfileData {
  id: string;
  clerkId: string;
  name: string;
  email: string;
  avatar: string;
  rollNumber: string;
  mobileNumber: string;
  branch: string;
  yearOrSemester: string;
  department: { id: string; name: string } | null;
  course: { id: string; name: string } | null;
  semester: { id: string; name: string; number?: number } | null;
  section: { id: string; name: string } | null;
  createdAt: string;
  availableSemesters: { id: string; name: string }[];
  availableSections: { id: string; name: string }[];
  // Expanded Profile & Verification Fields
  isVerified: boolean;
  idCardUrl?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  studentId?: string;
  universityRollNo?: string;
  classRollNo?: string;
  personalEmail?: string;
  officialEmail?: string;
}

export async function getStudentProfile(): Promise<StudentProfileData | null> {
  const { userId } = await auth();
  if (!userId) return null;

  await dbConnect();

  const [studentDoc, user] = await Promise.all([
    Student.findOne({ clerkId: userId })
      .populate("departmentId", "name")
      .populate("courseId", "name")
      .populate("semesterId", "name number")
      .populate("sectionId", "name")
      .lean(),
    currentUser(),
  ]);

  if (!studentDoc) return null;

  const resolvedName =
    studentDoc.name ||
    (user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "Student");

  const resolvedEmail =
    studentDoc.email ||
    user?.emailAddresses?.[0]?.emailAddress ||
    "";

  const resolvedAvatar =
    studentDoc.avatar ||
    user?.imageUrl ||
    "";

  // Fetch available semesters for the student's course (for progression editing)
  let availableSemesters: { id: string; name: string }[] = [];
  let availableSections: { id: string; name: string }[] = [];

  const courseId = studentDoc.courseId?._id || studentDoc.courseId;
  if (courseId) {
    const sems = await Semester.find({ courseId }).sort({ number: 1, name: 1 }).lean();
    availableSemesters = sems.map((s: any) => ({
      id: s._id.toString(),
      name: s.name || `Semester ${s.number || 1}`,
    }));
  }

  const semesterId = studentDoc.semesterId?._id || studentDoc.semesterId;
  if (semesterId) {
    const secs = await Section.find({ semesterId }).sort({ name: 1 }).lean();
    availableSections = secs.map((sec: any) => ({
      id: sec._id.toString(),
      name: sec.name,
    }));
  }

  return {
    id: studentDoc._id.toString(),
    clerkId: studentDoc.clerkId,
    name: resolvedName,
    email: resolvedEmail,
    avatar: resolvedAvatar,
    rollNumber: studentDoc.rollNumber || "Not Assigned",
    mobileNumber: studentDoc.mobileNumber || "",
    branch: studentDoc.branch || "",
    yearOrSemester: studentDoc.yearOrSemester || "",
    department: studentDoc.departmentId
      ? {
          id: (studentDoc.departmentId as any)._id?.toString() || "",
          name: (studentDoc.departmentId as any).name || "",
        }
      : null,
    course: studentDoc.courseId
      ? {
          id: (studentDoc.courseId as any)._id?.toString() || "",
          name: (studentDoc.courseId as any).name || "",
        }
      : null,
    semester: studentDoc.semesterId
      ? {
          id: (studentDoc.semesterId as any)._id?.toString() || "",
          name: (studentDoc.semesterId as any).name || `Semester ${(studentDoc.semesterId as any).number || 1}`,
          number: (studentDoc.semesterId as any).number,
        }
      : null,
    section: studentDoc.sectionId
      ? {
          id: (studentDoc.sectionId as any)._id?.toString() || "",
          name: (studentDoc.sectionId as any).name || "",
        }
      : null,
    createdAt: studentDoc.createdAt ? new Date(studentDoc.createdAt).toISOString() : new Date().toISOString(),
    availableSemesters,
    availableSections,
    // Expanded Fields
    isVerified: Boolean(studentDoc.isVerified),
    idCardUrl: studentDoc.idCardUrl || "",
    dob: studentDoc.dob || "",
    gender: studentDoc.gender || "",
    bloodGroup: studentDoc.bloodGroup || "",
    studentId: studentDoc.studentId || studentDoc.rollNumber || "",
    universityRollNo: studentDoc.universityRollNo || studentDoc.rollNumber || "",
    classRollNo: studentDoc.classRollNo || "",
    personalEmail: studentDoc.personalEmail || "",
    officialEmail: studentDoc.officialEmail || studentDoc.email || resolvedEmail,
  };
}

export interface UpdateProfileInput {
  mobileNumber?: string;
  semesterId?: string;
  sectionId?: string;
  avatar?: string;
  idCardUrl?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  studentId?: string;
  universityRollNo?: string;
  classRollNo?: string;
  personalEmail?: string;
  officialEmail?: string;
}

export async function updateStudentProfile(
  input: FormData | UpdateProfileInput
): Promise<{ success: boolean; message: string; idCardUrl?: string; avatar?: string }> {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, message: "Unauthorized. Please sign in." };
  }

  await dbConnect();

  const student = await Student.findOne({ clerkId: userId });
  if (!student) {
    return { success: false, message: "Student record not found." };
  }

  let mobileNumber: string | undefined;
  let personalEmail: string | undefined;
  let officialEmail: string | undefined;
  let dob: string | undefined;
  let gender: string | undefined;
  let bloodGroup: string | undefined;
  let studentId: string | undefined;
  let universityRollNo: string | undefined;
  let classRollNo: string | undefined;
  let semesterId: string | undefined;
  let sectionId: string | undefined;
  let avatarUrl: string | undefined;
  let idCardUrl: string | undefined;

  try {
    if (input instanceof FormData) {
      mobileNumber = (input.get("mobileNumber") as string) || undefined;
      personalEmail = (input.get("personalEmail") as string) || undefined;
      officialEmail = (input.get("officialEmail") as string) || undefined;
      dob = (input.get("dob") as string) || undefined;
      gender = (input.get("gender") as string) || undefined;
      bloodGroup = (input.get("bloodGroup") as string) || undefined;
      studentId = (input.get("studentId") as string) || undefined;
      universityRollNo = (input.get("universityRollNo") as string) || undefined;
      classRollNo = (input.get("classRollNo") as string) || undefined;
      semesterId = (input.get("semesterId") as string) || undefined;
      sectionId = (input.get("sectionId") as string) || undefined;
      avatarUrl = (input.get("avatar") as string) || undefined;
      idCardUrl = (input.get("idCardUrl") as string) || undefined;

      // Check for attached ID Card File -> Upload to Cloudinary
      const idCardFile = input.get("idCardFile") as File | null;
      if (idCardFile && idCardFile.size > 0) {
        const buffer = Buffer.from(await idCardFile.arrayBuffer());
        const uploadResult = await uploadToCloudinary(buffer, {
          folder: "college-community/student-id-cards",
          filename: `id_card_${student.rollNumber || student._id.toString()}_${idCardFile.name}`,
          mimeType: idCardFile.type,
        });
        idCardUrl = uploadResult.secure_url;
      }

      // Check for attached Avatar File -> Upload to Cloudinary
      const avatarFile = input.get("avatarFile") as File | null;
      if (avatarFile && avatarFile.size > 0) {
        const buffer = Buffer.from(await avatarFile.arrayBuffer());
        const uploadResult = await uploadToCloudinary(buffer, {
          folder: "college-community/student-avatars",
          filename: `avatar_${student.rollNumber || student._id.toString()}_${avatarFile.name}`,
          mimeType: avatarFile.type,
          resource_type: "image",
        });
        avatarUrl = uploadResult.secure_url;
      }
    } else {
      mobileNumber = input.mobileNumber;
      personalEmail = input.personalEmail;
      officialEmail = input.officialEmail;
      dob = input.dob;
      gender = input.gender;
      bloodGroup = input.bloodGroup;
      studentId = input.studentId;
      universityRollNo = input.universityRollNo;
      classRollNo = input.classRollNo;
      semesterId = input.semesterId;
      sectionId = input.sectionId;
      avatarUrl = input.avatar;
      idCardUrl = input.idCardUrl;
    }

    // Update Contact Info
    if (mobileNumber !== undefined) {
      student.mobileNumber = mobileNumber.trim();
    }
    if (personalEmail !== undefined) {
      student.personalEmail = personalEmail.trim().toLowerCase();
    }
    if (officialEmail !== undefined) {
      student.officialEmail = officialEmail.trim().toLowerCase();
    }

    // Update Personal Info
    if (dob !== undefined) {
      student.dob = dob.trim();
    }
    if (gender !== undefined) {
      student.gender = gender.trim();
    }
    if (bloodGroup !== undefined) {
      student.bloodGroup = bloodGroup.trim();
    }
    if (studentId !== undefined) {
      student.studentId = studentId.trim();
    }
    if (universityRollNo !== undefined) {
      const formattedRoll = universityRollNo.trim().toUpperCase();
      student.universityRollNo = formattedRoll;
      student.rollNumber = formattedRoll; // keep synced
    }
    if (classRollNo !== undefined) {
      student.classRollNo = classRollNo.trim();
    }

    // Update Avatar and ID Card Document
    if (avatarUrl !== undefined) {
      student.avatar = avatarUrl;
    }
    if (idCardUrl !== undefined) {
      student.idCardUrl = idCardUrl;
    }

    // Update Semester Progression if provided
    if (semesterId && mongoose.Types.ObjectId.isValid(semesterId)) {
      const semDoc = await Semester.findById(semesterId);
      if (semDoc) {
        student.semesterId = semDoc._id as mongoose.Types.ObjectId;
        student.yearOrSemester = semDoc.name || `Semester ${semDoc.number || 1}`;
      }
    }

    // Update Section if provided
    if (sectionId && mongoose.Types.ObjectId.isValid(sectionId)) {
      const secDoc = await Section.findById(sectionId);
      if (secDoc) {
        student.sectionId = secDoc._id as mongoose.Types.ObjectId;
      }
    }

    await student.save();

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");

    return {
      success: true,
      message: "Profile details updated successfully.",
      idCardUrl: student.idCardUrl,
      avatar: student.avatar,
    };
  } catch (error: any) {
    console.error("[Student Profile] Update error:", error);
    return { success: false, message: error?.message || "Failed to update profile details." };
  }
}

