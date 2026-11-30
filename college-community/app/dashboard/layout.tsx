import { Suspense } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import BlockedAccountScreen from "@/components/student/BlockedAccountScreen";
import { resolveVerificationStatus } from "@/lib/student-verification";
import DashboardLoading from "./loading";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  await dbConnect();
  const [studentDoc, user] = await Promise.all([
    Student.findOne({ clerkId: userId }).lean(),
    currentUser(),
  ]);

  if (!studentDoc || !studentDoc.isOnboarded) {
    redirect("/onboarding");
  }

  const displayName = studentDoc.name || user?.firstName || "Student";
  const verificationStatus = resolveVerificationStatus(studentDoc);

  if (verificationStatus === "blocked") {
    return (
      <BlockedAccountScreen
        studentName={displayName}
        email={studentDoc.email}
      />
    );
  }

  // Prioritize custom MongoDB avatar over Clerk's default imageUrl
  const displayAvatar = studentDoc.avatar || user?.imageUrl || "";
  const displayRoll = (studentDoc as { universityRollNo?: string }).universityRollNo || studentDoc.rollNumber || "";

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      {/* ── Persistent Global Navigation Header across ALL Dashboard Routes ── */}
      <DashboardHeader
        displayName={displayName}
        rollNumber={displayRoll}
        email={studentDoc.email}
        avatar={displayAvatar}
      />
      <Suspense fallback={<DashboardLoading />}>
        {children}
      </Suspense>
    </div>
  );
}
