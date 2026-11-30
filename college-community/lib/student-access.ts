import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import {
  resolveVerificationStatus,
  type StudentVerificationStatus,
} from "@/lib/student-verification";

export type StudentAccessResult =
  | {
      ok: true;
      userId: string;
      student: Record<string, unknown>;
      verificationStatus: StudentVerificationStatus;
    }
  | {
      ok: false;
      reason: "unauthenticated" | "not_found" | "blocked" | "unverified";
      error: string;
    };

/**
 * Verifies the authenticated student's MongoDB record and verificationStatus.
 * Blocks any account with `verificationStatus === "blocked"`, and optionally
 * restricts features to `verificationStatus === "verified"`.
 */
export async function verifyStudentAccess(options?: {
  requireVerified?: boolean;
}): Promise<StudentAccessResult> {
  const { userId } = await auth();

  if (!userId) {
    return {
      ok: false,
      reason: "unauthenticated",
      error: "Unauthorized: Please sign in.",
    };
  }

  await dbConnect();

  const studentDoc = await Student.findOne({ clerkId: userId }).lean();
  if (!studentDoc) {
    return {
      ok: false,
      reason: "not_found",
      error: "Student record not found.",
    };
  }

  const verificationStatus = resolveVerificationStatus(studentDoc);

  if (verificationStatus === "blocked") {
    return {
      ok: false,
      reason: "blocked",
      error: "Your account is blocked by the administrator.",
    };
  }

  if (options?.requireVerified && verificationStatus !== "verified") {
    return {
      ok: false,
      reason: "unverified",
      error: "Your account must be verified by an admin to access this feature.",
    };
  }

  return {
    ok: true,
    userId,
    student: studentDoc as unknown as Record<string, unknown>,
    verificationStatus,
  };
}
