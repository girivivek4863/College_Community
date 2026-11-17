"use client";

import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";

export default function SyncSession() {
  const { user, isLoaded } = useUser();
  const [statusText, setStatusText] = useState("Syncing your session credentials...");

  useEffect(() => {
    let isCancelled = false;

    async function syncToken() {
      if (!isLoaded || !user) return;

      try {
        setStatusText("Refreshing verified session...");
        // Critical step: Force Clerk SDK to fetch fresh JWT containing publicMetadata.isOnboarded: true
        await user.reload();

        if (!isCancelled) {
          setStatusText("Redirecting to dashboard...");
          // Safe to navigate now: fresh session token is saved in cookie
          window.location.href = "/dashboard";
        }
      } catch (err) {
        console.error("[SyncSession] Error reloading user token:", err);
        // Fallback navigation in case of transient reload network error
        if (!isCancelled) {
          window.location.href = "/dashboard";
        }
      }
    }

    syncToken();

    return () => {
      isCancelled = true;
    };
  }, [isLoaded, user]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 text-center">
      <div className="h-10 w-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
      <h2 className="text-base font-bold text-gray-900">Finalizing Setup</h2>
      <p className="text-xs text-gray-500 mt-1 max-w-xs">{statusText}</p>
    </div>
  );
}

