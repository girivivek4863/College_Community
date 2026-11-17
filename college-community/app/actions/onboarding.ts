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

    // Fetch Clerk user details for current session
    const clerkUser = await currentUser();
    const primaryEmail =
      clerkUser?.emailAddresses?.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress || clerkUser?.emailAddresses?.[0]?.emailAddress || "";

    const fullName =
      `${clerkUser?.firstName ?? ""} ${clerkUser?.lastName ?? ""}`.trim() ||
      primaryEmail.split("@")[0] ||
      "Student";

    // Check if an existing student record already exists for this user (by clerkId or email)
    const existingDoc = await Student.findOne(
      primaryEmail
        ? { $or: [{ clerkId: userId }, { email: primaryEmail.toLowerCase() }] }
        : { clerkId: userId }
    );

    // Strictly check if the roll number is already taken by ANOTHER student
    // Exclude both current userId and existing document _id so the user's own record is never flagged
    const rollConflictQuery: any = {
      rollNumber,
      clerkId: { $ne: userId },
    };
    if (existingDoc) {
      rollConflictQuery._id = { $ne: existingDoc._id };
    }

    const duplicateStudent = await Student.findOne(rollConflictQuery);

    if (duplicateStudent) {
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

    // Build the $set payload strictly with new academic fields
    const updatePayload: Record<string, any> = {
      rollNumber,
      branch: branchName,
      yearOrSemester: semesterName,
      isOnboarded: true,
    };

    if (resolvedDeptId) updatePayload.departmentId = resolvedDeptId;
    if (resolvedCourseId) updatePayload.courseId = resolvedCourseId;
    if (resolvedSemesterId) updatePayload.semesterId = resolvedSemesterId;
    if (resolvedSectionId) updatePayload.sectionId = resolvedSectionId;

    // Atomic update/upsert:
    // - $set ONLY contains academic credentials and isOnboarded
    // - $setOnInsert ONLY contains clerk/user fields for fallback creation
    // Zero key overlap prevents MongoDB path conflict errors
    await Student.findOneAndUpdate(
      existingDoc ? { _id: existingDoc._id } : { clerkId: userId },
      {
        $set: updatePayload,
        $setOnInsert: {
          clerkId: userId,
          email: primaryEmail.toLowerCase(),
          name: fullName,
          firstName: clerkUser?.firstName ?? "",
          lastName: clerkUser?.lastName ?? "",
          avatar: clerkUser?.imageUrl ?? "",
          role: "student",
        },
      },
      { new: true, upsert: true }
    );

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

    // Clear Next.js router and page caches across all student dashboards and onboarding
    revalidatePath("/dashboard");
    revalidatePath("/onboarding");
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
