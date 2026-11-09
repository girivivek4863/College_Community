"use server";

import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import Department from "@/models/Department";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";

export interface OnboardingResult {
  success: boolean;
  message?: string;
}

export async function completeOnboarding(formData: {
  rollNumber: string;
  department: string;
  semester: string;
  section?: string;
}): Promise<OnboardingResult> {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, message: "Unauthorized. Please sign in to continue." };
  }

  const rollNumber = formData.rollNumber?.trim().toUpperCase();
  const departmentNameOrId = formData.department?.trim();
  const semester = formData.semester?.trim();
  const section = formData.section?.trim().toUpperCase();

  // Basic validation
  if (!rollNumber) {
    return { success: false, message: "University Roll Number is required." };
  }
  if (!departmentNameOrId) {
    return { success: false, message: "Department/Branch is required." };
  }
  if (!semester) {
    return { success: false, message: "Semester/Year is required." };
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

    // Resolve Department ID if an existing Department is referenced
    let departmentId: mongoose.Types.ObjectId | undefined = undefined;
    let branchName = departmentNameOrId;

    if (mongoose.Types.ObjectId.isValid(departmentNameOrId)) {
      const deptDoc = await Department.findById(departmentNameOrId);
      if (deptDoc) {
        departmentId = deptDoc._id as mongoose.Types.ObjectId;
        branchName = deptDoc.name;
      }
    } else {
      const deptDoc = await Department.findOne({
        name: { $regex: new RegExp(`^${departmentNameOrId}$`, "i") },
      });
      if (deptDoc) {
        departmentId = deptDoc._id as mongoose.Types.ObjectId;
        branchName = deptDoc.name;
      }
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
    user.yearOrSemester = semester;
    if (departmentId) {
      user.departmentId = departmentId;
    }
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

