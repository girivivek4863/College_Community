import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getStudentProfile } from "@/app/actions/student-profile";

export const metadata = {
  title: "Account Settings — Student Hub",
  description: "Configure student preferences, session security, and notification options.",
};

export default async function StudentSettingsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const profile = await getStudentProfile();

  if (!profile) {
    redirect("/onboarding");
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 pb-16">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Student Account Settings
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your account security, campus notifications, and academic privacy.
          </p>
        </div>

        {/* Profile Card Shortcut */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt={profile.name}
                className="h-12 w-12 rounded-xl object-cover ring-2 ring-indigo-50"
              />
            ) : (
              <div className="h-12 w-12 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm">
                {profile.name.charAt(0)}
              </div>
            )}
            <div>
              <p className="text-sm font-bold text-gray-900">{profile.name}</p>
              <p className="text-xs text-gray-500 font-mono">Roll: {profile.rollNumber} • {profile.email}</p>
            </div>
          </div>

          <Link
            href="/dashboard/profile"
            className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition border border-indigo-100 self-start sm:self-auto"
          >
            <span>View Full Profile</span>
            <span>&rarr;</span>
          </Link>
        </div>

        {/* Privacy & Notifications Settings */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
            Campus Notifications &amp; Alerts
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-800">Urgent Campus Announcements</p>
                <p className="text-[11px] text-gray-500">Show priority banner circulars and exam notifications on dashboard.</p>
              </div>
              <span className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 rounded-full border border-emerald-200">
                Enabled
              </span>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <div>
                <p className="text-xs font-semibold text-gray-800">Discussion Room Updates</p>
                <p className="text-[11px] text-gray-500">Receive live forum activity alerts in your joined clubs.</p>
              </div>
              <span className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 rounded-full border border-emerald-200">
                Enabled
              </span>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <div>
                <p className="text-xs font-semibold text-gray-800">Lost &amp; Found Item Alerts</p>
                <p className="text-[11px] text-gray-500">Notified when items matching your cohort are reported.</p>
              </div>
              <span className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 rounded-full border border-emerald-200">
                Enabled
              </span>
            </div>
          </div>
        </div>

        {/* Institutional Identity Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
            Institutional Verification
          </h2>
          <div className="text-xs text-gray-600 space-y-1.5">
            <p>
              <strong className="text-gray-800">Authentication Provider:</strong> Clerk Enterprise Identity
            </p>
            <p>
              <strong className="text-gray-800">Institutional Database:</strong> Verified MongoDB Student Record
            </p>
            <p>
              <strong className="text-gray-800">Academic Hierarchy:</strong> {profile.department?.name || "Department"} / {profile.course?.name || profile.branch} / {profile.semester?.name || profile.yearOrSemester}
            </p>
          </div>
        </div>
      </main>
  );
}

