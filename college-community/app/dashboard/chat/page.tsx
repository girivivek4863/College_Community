import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import StudentProfileDropdown from "@/components/student/StudentProfileDropdown";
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
    <div className="min-h-screen bg-gray-50 flex flex-col text-gray-900">
      {/* ── Top Navigation Bar ── */}
      <header className="h-16 border-b border-gray-200/80 bg-white/95 backdrop-blur-md sticky top-0 z-30 shrink-0">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/20 group-hover:bg-indigo-500 transition">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21" />
                </svg>
              </div>
              <span className="font-bold text-gray-900 tracking-tight text-base sm:text-lg">
                College<span className="text-indigo-600">Community</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 pl-4 border-l border-gray-200">
              <Link
                href="/dashboard"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Dashboard
              </Link>
              <Link
                href="/dashboard/resources"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Academic Resources
              </Link>
              <Link
                href="/dashboard/lost-and-found"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Lost &amp; Found
              </Link>
              <Link
                href="/dashboard/clubs"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Clubs
              </Link>
              <Link
                href="/dashboard/chat"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-indigo-700 bg-indigo-50 border border-indigo-100 transition"
              >
                Chat &amp; Discussions
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-xs font-semibold text-gray-600 hover:text-indigo-600 flex items-center gap-1"
            >
              &larr; Back to Dashboard
            </Link>
            <StudentProfileDropdown
              name={studentName}
              email={studentDoc?.email || user?.emailAddresses?.[0]?.emailAddress}
              avatar={user?.imageUrl || studentDoc?.avatar}
              rollNumber={studentDoc?.rollNumber}
            />
          </div>
        </div>
      </header>

      {/* ── Chat Dual Pane Body ── */}
      <div className="flex-1 w-full max-w-7xl mx-auto overflow-hidden">
        <ChatRoom
          initialChannels={channels}
          initialActiveChannelId={initialActiveChannelId}
          initialMessages={initialMessages}
          currentUserId={userId}
          currentUserName={studentName}
        />
      </div>
    </div>
  );
}

