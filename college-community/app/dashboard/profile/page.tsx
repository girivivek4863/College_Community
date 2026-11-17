import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getStudentProfile } from "@/app/actions/student-profile";
import StudentProfileCard from "@/components/student/StudentProfileCard";
import DashboardHeader from "@/components/dashboard/DashboardHeader";

export const metadata = {
  title: "My Profile — Student Identity Hub",
  description: "View and manage your college credentials, personal details, contact information, and academic hierarchy.",
};

export default async function StudentProfilePage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const profile = await getStudentProfile();

  if (!profile) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-screen bg-gray-50/70 text-gray-900 pb-16">
      {/* ── Top Header Navigation ── */}
      <DashboardHeader
        displayName={profile.name}
        rollNumber={profile.universityRollNo || profile.rollNumber}
        email={profile.email}
        avatar={profile.avatar}
      />

      {/* ── Main Profile Container ── */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <StudentProfileCard initialProfile={profile} />
      </main>
    </div>
  );
}
