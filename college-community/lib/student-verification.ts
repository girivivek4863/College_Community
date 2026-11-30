export const STUDENT_VERIFICATION_STATUSES = [
  "unverified",
  "verified",
  "blocked",
] as const;

export type StudentVerificationStatus =
  (typeof STUDENT_VERIFICATION_STATUSES)[number];

/**
 * Resolves the canonical verification status from a Student document,
 * handling legacy records that only have the boolean `isVerified` field.
 */
export function resolveVerificationStatus(doc: {
  verificationStatus?: string | null;
  isVerified?: boolean | null;
}): StudentVerificationStatus {
  if (
    doc.verificationStatus === "verified" ||
    doc.verificationStatus === "unverified" ||
    doc.verificationStatus === "blocked"
  ) {
    return doc.verificationStatus;
  }
  return doc.isVerified ? "verified" : "unverified";
}
