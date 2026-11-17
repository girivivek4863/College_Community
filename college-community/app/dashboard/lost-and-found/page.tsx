import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getActiveItems } from "@/app/actions/lost-and-found";
import LostAndFoundGallery from "@/components/student/LostAndFoundGallery";

export const metadata = {
  title: "Lost & Found — Student Hub",
  description: "Report and browse lost and found items across the college campus.",
};

export default async function LostAndFoundPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const [items, user] = await Promise.all([
    getActiveItems(),
    currentUser(),
  ]);

  const studentName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "Student";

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

