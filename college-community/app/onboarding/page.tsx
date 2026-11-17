import { connection } from 'next/server';
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import Department from "@/models/Department";
import OnboardingForm from "@/components/student/OnboardingForm";
import SyncSession from "./SyncSession";

export const metadata = {
  title: "Student Onboarding — College Community",
  description: "Complete your college profile to access campus discussions, sections, and events.",
};

export const instant = false;

export default async function OnboardingPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  await dbConnect();

  await connection();
  // Your existing code below this point
  // const student = await Student.findOne({ clerkId: userId }).lean();

  const user = await currentUser();
  const primaryEmail =
    user?.emailAddresses?.find((e) => e.id === user.primaryEmailAddressId)?.emailAddress ||
    user?.emailAddresses?.[0]?.emailAddress ||
    "";

  // Check if student is already onboarded; if so, redirect directly to dashboard
  const student = await Student.findOne(
    primaryEmail
      ? { $or: [{ clerkId: userId }, { email: primaryEmail.toLowerCase() }] }
      : { clerkId: userId }
  ).lean();

  if (student && student.isOnboarded) {
    try {
      const client = await clerkClient();
      await client.users.updateUserMetadata(userId, {
        publicMetadata: {
          isOnboarded: true,
          rollNumber: student.rollNumber,
          branch: student.branch,
          semester: student.yearOrSemester,
        },
      });
    } catch (err) {
      console.warn("[Onboarding] Error syncing Clerk metadata:", err);
    }

    return <SyncSession />;
  }

  // Fetch departments from database if available
  const departments = await Department.find({}, "_id name")
    .sort({ name: 1 })
    .lean();

  const formattedDepts = departments.map((d: any) => ({
    _id: d._id.toString(),
    name: d.name,
  }));

  const userFullName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() ||
    student?.name ||
    "Student";
  const userEmail =
    primaryEmail || student?.email || "";

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50/50 via-white to-gray-50 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-xl">
        {/* Top brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 mb-3">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Complete Your Student Profile
          </h1>
          <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto">
            Link your academic credentials to unlock access to your branch community, sections, and class discussions.
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-gray-200/80 bg-white p-6 sm:p-8 shadow-xl shadow-gray-200/50">
          <OnboardingForm
            departments={formattedDepts}
            userFullName={userFullName}
            userEmail={userEmail}
          />
        </div>

        {/* Footer info */}
        <p className="mt-6 text-center text-xs text-gray-400">
          College Community Platform • Protected Student Network
        </p>
      </div>
    </main>
  );
}

