"use server";

import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

export interface OnboardingResult {
  success: boolean;
  message?: string;
}

export interface OnboardingFormData {
  rollNumber: string;
  departmentId?: string;
  courseId?: string;
  semesterId?: string;
  sectionId?: string;
  // Fallbacks for backwards compatibility
  department?: string;
  semester?: string;
  section?: string;
}

export async function completeOnboarding(formData: OnboardingFormData): Promise<OnboardingResult> {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, message: "Unauthorized. Please sign in to continue." };
  }

  const rollNumber = formData.rollNumber?.trim().toUpperCase();
  const departmentId = formData.departmentId?.trim();
  const courseId = formData.courseId?.trim();
  const semesterId = formData.semesterId?.trim();
  const sectionId = formData.sectionId?.trim();

  // Basic validation
  if (!rollNumber) {
    return { success: false, message: "University Roll Number is required." };
  }

  // Ensure either hierarchical IDs or legacy fields are present
  if (!departmentId && !formData.department?.trim()) {
    return { success: false, message: "Department selection is required." };
  }
  if (!courseId && !formData.department?.trim()) {
    return { success: false, message: "Course / Branch selection is required." };
  }
  if (!semesterId && !formData.semester?.trim()) {
    return { success: false, message: "Semester selection is required." };
  }

  try {
    await dbConnect();

    // Check if roll number is already used by another student
    const existingStudent = await Student.findOne({
      rollNumber,
      clerkId: { $ne: userId },
    });

    if (existingStudent) {
      return {
        success: false,
        message: "This University Roll Number is already registered by another student.",
      };
    }

    // Resolve entities from IDs if provided
    let resolvedDeptId: mongoose.Types.ObjectId | undefined = undefined;
    let resolvedCourseId: mongoose.Types.ObjectId | undefined = undefined;
    let resolvedSemesterId: mongoose.Types.ObjectId | undefined = undefined;
    let resolvedSectionId: mongoose.Types.ObjectId | undefined = undefined;
    let branchName = "";
    let semesterName = "";

    if (departmentId && mongoose.Types.ObjectId.isValid(departmentId)) {
      const deptDoc = await Department.findById(departmentId);
      if (deptDoc) {
        resolvedDeptId = deptDoc._id as mongoose.Types.ObjectId;
      }
    }

    if (courseId && mongoose.Types.ObjectId.isValid(courseId)) {
      const courseDoc = await Course.findById(courseId);
      if (courseDoc) {
        resolvedCourseId = courseDoc._id as mongoose.Types.ObjectId;
        branchName = courseDoc.name;
        if (!resolvedDeptId && courseDoc.departmentId) {
          resolvedDeptId = courseDoc.departmentId as mongoose.Types.ObjectId;
        }
      }
    }

    if (semesterId && mongoose.Types.ObjectId.isValid(semesterId)) {
      const semDoc = await Semester.findById(semesterId);
      if (semDoc) {
        resolvedSemesterId = semDoc._id as mongoose.Types.ObjectId;
        semesterName = semDoc.name || `Semester ${semDoc.number || 1}`;
      }
    }

    if (sectionId && mongoose.Types.ObjectId.isValid(sectionId)) {
      const secDoc = await Section.findById(sectionId);
      if (secDoc) {
        resolvedSectionId = secDoc._id as mongoose.Types.ObjectId;
      }
    }

    // Fallback handling for legacy inputs
    if (!branchName) {
      const rawDept = formData.department?.trim() || "";
      if (rawDept && mongoose.Types.ObjectId.isValid(rawDept)) {
        const d = await Department.findById(rawDept);
        if (d) {
          resolvedDeptId = d._id as mongoose.Types.ObjectId;
          branchName = d.name;
        }
      } else if (rawDept) {
        branchName = rawDept;
      }
    }

    if (!semesterName) {
      semesterName = formData.semester?.trim() || "Semester 1";
    }

    // Ensure student record exists in MongoDB (in case webhook hasn't finished)
    let user = await Student.findOne({ clerkId: userId });
    if (!user) {
      const clerkUser = await currentUser();
      const primaryEmail =
        clerkUser?.emailAddresses?.find(
          (e) => e.id === clerkUser.primaryEmailAddressId
        )?.emailAddress || clerkUser?.emailAddresses?.[0]?.emailAddress || "";

      const fullName =
        `${clerkUser?.firstName ?? ""} ${clerkUser?.lastName ?? ""}`.trim() ||
        primaryEmail.split("@")[0] ||
        "Student";

      user = await Student.create({
        clerkId: userId,
        email: primaryEmail,
        name: fullName,
        firstName: clerkUser?.firstName ?? "",
        lastName: clerkUser?.lastName ?? "",
        avatar: clerkUser?.imageUrl ?? "",
      });
    }

    // Update student details and mark isOnboarded: true
    user.rollNumber = rollNumber;
    user.branch = branchName;
    user.yearOrSemester = semesterName;
    if (resolvedDeptId) user.departmentId = resolvedDeptId;
    if (resolvedCourseId) user.courseId = resolvedCourseId;
    if (resolvedSemesterId) user.semesterId = resolvedSemesterId;
    if (resolvedSectionId) user.sectionId = resolvedSectionId;
    user.isOnboarded = true;

    await user.save();

    // Update Clerk user's public metadata so session claims are aware of onboarding
    try {
      const client = await clerkClient();
      await client.users.updateUserMetadata(userId, {
        publicMetadata: {
          isOnboarded: true,
          rollNumber,
          branch: branchName,
          semester: semesterName,
        },
      });
    } catch (clerkErr) {
      console.warn("[Onboarding] Note: Clerk metadata update skipped or failed:", clerkErr);
    }

    revalidatePath("/", "layout");
    return { success: true };
  } catch (error: any) {
    console.error("[Onboarding] Error completing onboarding:", error);
    return {
      success: false,
      message: error?.message || "Internal server error saving onboarding details.",
    };
  }
}
