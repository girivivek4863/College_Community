"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";

interface BlockedAccountScreenProps {
  studentName?: string;
  email?: string;
}

export default function BlockedAccountScreen({
  studentName,
  email,
}: BlockedAccountScreenProps) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await signOut();
      router.push("/sign-in");
    } catch (err) {
      console.error("[BlockedAccountScreen] Sign out error:", err);
      router.push("/sign-in");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full rounded-3xl border border-red-200 bg-white p-8 shadow-xl text-center space-y-6">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600 shadow-xs">
          <svg
            className="h-8 w-8"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.8}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-bold text-red-700">
            <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
            Access Restricted
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 pt-1">
            Account Suspended / Blocked
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Your account has been blocked by the college administrator. Access to all campus portal features has been restricted. Please contact college administration for assistance.
          </p>
        </div>

        {(studentName || email) && (
          <div className="rounded-2xl bg-gray-50 border border-gray-200 px-4 py-3 text-xs text-gray-600 space-y-0.5">
            {studentName && <p className="font-bold text-gray-900">{studentName}</p>}
            {email && <p className="text-gray-500">{email}</p>}
          </div>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#c01026] hover:bg-[#a00d20] px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-950/20 transition disabled:opacity-60"
        >
          {isSigningOut ? (
            <>
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Signing out...</span>
            </>
          ) : (
            <>
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
                />
              </svg>
              <span>Sign Out / Logout</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
