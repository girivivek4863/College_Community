import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getAccessibleChannels, getMessages } from "@/app/actions/chat";
import Student from "@/models/Student";
import ChatRoom from "@/components/student/ChatRoom";

export const metadata = {
  title: "Community Chat & Forums — Student Hub",
  description: "Real-time student discussions, club channels, and cohort forums.",
};

export default async function StudentChatPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const [channels, user, studentDoc] = await Promise.all([
    getAccessibleChannels(),
    currentUser(),
    Student.findOne({ clerkId: userId }).lean(),
  ]);

  const studentName =
    studentDoc?.name ||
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

