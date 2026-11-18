"use client";

import { useState } from "react";
import ToastContainer, { ToastMessage } from "@/components/admin/Toast";
import AnnouncementManager from "@/components/admin/AnnouncementManager";
import BannerManager from "@/components/admin/BannerManager";
import type { AdminAnnouncementItem } from "@/app/actions/admin-content";
import type { AcademicDeptOption } from "@/types/audience";

interface ContentManagementProps {
  initialAnnouncements: AdminAnnouncementItem[];
  departments: AcademicDeptOption[];
  initialBanners: Array<{
    id: string;
    imageUrl: string;
    altText: string;
    redirectLink?: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  }>;
}

export default function ContentManagementTabs({
  initialAnnouncements,
  departments,
  initialBanners,
}: ContentManagementProps) {
  const [activeTab, setActiveTab] = useState<"announcements" | "banners">("announcements");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* ── Page Header & Tabs Switcher ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Content Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure campus-wide hero banners and official cohort announcements.
          </p>
        </div>

        {/* Tab Pills */}
        <div className="inline-flex rounded-xl bg-gray-100 p-1 border border-gray-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("announcements")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === "announcements"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <span>📢 Announcements</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === "announcements"
                  ? "bg-indigo-100 text-indigo-800"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              {initialAnnouncements.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("banners")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === "banners"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <span>🖼️ Hero Banners</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === "banners"
                  ? "bg-indigo-100 text-indigo-800"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              {initialBanners.length}
            </span>
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      {activeTab === "announcements" ? (
        <AnnouncementManager
          initialAnnouncements={initialAnnouncements}
          departments={departments}
          onNotify={addToast}
        />
      ) : (
        <BannerManager
          initialBanners={initialBanners}
          onNotify={addToast}
        />
      )}
    </div>
  );
}

