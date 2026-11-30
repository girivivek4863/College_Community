import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getAccessibleChannels, getMessages } from "@/app/actions/chat";
import { verifyStudentAccess } from "@/lib/student-access";
import ChatRoom from "@/components/student/ChatRoom";
import VerificationRequiredCard from "@/components/student/VerificationRequiredCard";

export const metadata = {
  title: "Community Chat & Forums — Student Hub",
  description: "Real-time student discussions, club channels, and cohort forums.",
};

export default async function StudentChatPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    if (access.reason === "not_found") redirect("/onboarding");
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-16">
        <VerificationRequiredCard moduleName="Community Chat" />
      </main>
    );
  }

  const [channels, user] = await Promise.all([
    getAccessibleChannels(),
    currentUser(),
  ]);

  const studentName =
    (access.student.name as string) ||
    (user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "Student");

  const initialActiveChannelId = channels[0]?.id || "";
  const initialMessages = initialActiveChannelId
    ? await getMessages(initialActiveChannelId)
    : [];

  return (
    <div className="h-[calc(100vh-4rem)] w-full max-w-7xl mx-auto overflow-hidden">
      <ChatRoom
        initialChannels={channels}
        initialActiveChannelId={initialActiveChannelId}
        initialMessages={initialMessages}
        currentUserId={userId}
        currentUserName={studentName}
      />
    </div>
  );
}

