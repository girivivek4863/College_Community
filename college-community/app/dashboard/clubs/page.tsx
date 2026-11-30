import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getAllClubs } from "@/app/actions/student-clubs";
import { verifyStudentAccess } from "@/lib/student-access";
import ClubDiscovery from "@/components/student/ClubDiscovery";
import VerificationRequiredCard from "@/components/student/VerificationRequiredCard";

export const metadata = {
  title: "Clubs & Societies — Student Hub",
  description: "Browse, discover, and join student clubs, cultural societies, technical groups, and sports teams.",
};

export default async function StudentClubsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    if (access.reason === "not_found") redirect("/onboarding");
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-16">
        <VerificationRequiredCard moduleName="Campus Clubs" />
      </main>
    );
  }

  const clubs = await getAllClubs();

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-16">
      <ClubDiscovery initialClubs={clubs} />
    </main>
  );
}

