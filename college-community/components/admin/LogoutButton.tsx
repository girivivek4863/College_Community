"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * LogoutButton — client component.
 *
 * POSTs to /api/admin/logout (which clears the HttpOnly cookie server-side),
 * then hard-redirects to the login page and refreshes the RSC cache so any
 * server components depending on the session are re-evaluated.
 */
export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/logout", { method: "POST" });
      if (res.ok) {
        router.push("/admin/login");
        router.refresh(); // purge RSC cache — server components re-run on next visit
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      aria-label="Sign out of admin panel"
      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200
                 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-sm
                 hover:bg-red-50 hover:text-red-600 hover:border-red-200
                 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
                 focus-visible:outline-indigo-500
                 disabled:cursor-not-allowed disabled:opacity-60
                 transition-colors duration-150"
    >
      {loading ? (
        <>
          <svg
            className="h-3.5 w-3.5 animate-spin"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          Signing out…
        </>
      ) : (
        <>
          {/* Arrow-right-on-rectangle (logout icon) */}
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0
                 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25
                 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
            />
          </svg>
          Sign out
        </>
      )}
    </button>
  );
}

