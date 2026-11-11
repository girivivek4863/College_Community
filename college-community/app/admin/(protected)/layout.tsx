import { type ReactNode } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import LogoutButton from "@/components/admin/LogoutButton";

export const metadata = { title: "Admin — College Community" };
export const instant = false;

/**
 * Layout for all protected admin pages (everything under /admin except /admin/login).
 *
 * Uses a route group `(protected)` so the login page keeps its own bare layout
 * while every other admin page gets this persistent top nav.
 *
 * The middleware guarantees the token is valid by the time this layout renders,
 * so we can safely read the admin's email from it for the nav bar.
 */
export default async function AdminProtectedLayout({ children }: { children: ReactNode }) {
  // next/headers cookies() is async in Next.js 15+
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value ?? "";

  let adminEmail = "Admin";
  try {
    const payload = await verifyAdminJwt(token);
    adminEmail = payload.sub ?? "Admin";
  } catch {
    /* middleware already handles invalid tokens; degrade gracefully */
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Sticky top navigation ── */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

          {/* Brand mark */}
          <div className="flex items-center gap-6">
            <Link href="/admin/dashboard" className="flex items-center gap-2.5 group">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 group-hover:bg-indigo-500 transition">
                {/* Academic building icon */}
                <svg
                  className="h-5 w-5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.8}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6
                       9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551
                       0-5.056.2-7.5.582V21"
                  />
                </svg>
              </div>
              <span className="text-sm font-semibold text-gray-900 tracking-tight">
                College Community{" "}
                <span className="text-indigo-600">Admin</span>
              </span>
            </Link>

            {/* Nav tabs */}
            <nav className="hidden md:flex items-center gap-1 pl-4 border-l border-gray-200">
              <Link
                href="/admin/dashboard"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Dashboard
              </Link>
              <Link
                href="/admin/academic"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Academic Structure
              </Link>
              <Link
                href="/admin/content-management"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Content Management
              </Link>
              <Link
                href="/admin/resources"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Academic Resources
              </Link>
              <Link
                href="/admin/timetable"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Timetable
              </Link>
              <Link
                href="/admin/lost-and-found"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Lost &amp; Found
              </Link>
              <Link
                href="/admin/clubs"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Clubs
              </Link>
              <Link
                href="/admin/discussions"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition"
              >
                Discussions
              </Link>
            </nav>
          </div>

          {/* Right side — authenticated user + logout */}
          <div className="flex items-center gap-4">
            {/* Avatar initial + email */}
            <div className="hidden items-center gap-2.5 sm:flex">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full
                           bg-indigo-100 text-xs font-semibold text-indigo-700 select-none"
              >
                {adminEmail[0]?.toUpperCase() ?? "A"}
              </span>
              <span className="text-sm text-gray-600">{adminEmail}</span>
            </div>

            <LogoutButton />
          </div>
        </div>
      </header>

      {/* ── Page content ── */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

