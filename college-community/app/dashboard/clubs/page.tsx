import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getAllClubs } from "@/app/actions/student-clubs";
import ClubDiscovery from "@/components/student/ClubDiscovery";

export const metadata = {
  title: "Clubs & Societies — Student Hub",
  description: "Browse, discover, and join student clubs, cultural societies, technical groups, and sports teams.",
};

export default async function StudentClubsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const clubs = await getAllClubs();

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-16">
      <ClubDiscovery initialClubs={clubs} />
    </main>
  );
}

