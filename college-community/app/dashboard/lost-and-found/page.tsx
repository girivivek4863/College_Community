import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getActiveItems } from "@/app/actions/lost-and-found";
import { verifyStudentAccess } from "@/lib/student-access";
import LostAndFoundGallery from "@/components/student/LostAndFoundGallery";
import VerificationRequiredCard from "@/components/student/VerificationRequiredCard";

export const metadata = {
  title: "Lost & Found — Student Hub",
  description: "Report and browse lost and found items across the college campus.",
};

export default async function LostAndFoundPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    if (access.reason === "not_found") redirect("/onboarding");
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-16">
        <VerificationRequiredCard moduleName="Lost & Found" />
      </main>
    );
  }

  const [items, user] = await Promise.all([
    getActiveItems(),
    currentUser(),
  ]);

  const studentName =
    (access.student.name as string) ||
    (user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "Student");

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-16">
      <LostAndFoundGallery
        initialItems={items}
        currentUserId={userId}
        studentName={studentName}
      />
    </main>
  );
}

