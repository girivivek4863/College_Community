"use client";

import { useState, useTransition } from "react";
import {
  createBanner,
  updateBanner,
  toggleBannerStatus,
  deleteBanner,
  BannerFormData,
} from "@/app/actions/admin-content";

interface BannerItem {
  id: string;
  imageUrl: string;
  altText: string;
  redirectLink?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface BannerManagerProps {
  initialBanners: BannerItem[];
  onNotify: (message: string, type: "success" | "error" | "info") => void;
}

export default function BannerManager({
  initialBanners,
  onNotify,
}: BannerManagerProps) {
  const [banners, setBanners] = useState<BannerItem[]>(initialBanners);
  const [isPending, startTransition] = useTransition();

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [altText, setAltText] = useState("");
  const [redirectLink, setRedirectLink] = useState("");
  const [isActive, setIsActive] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setImageUrl("");
    setAltText("");
    setRedirectLink("");
    setIsActive(true);
  };

  const handleEditClick = (b: BannerItem) => {
    setEditingId(b.id);
    setImageUrl(b.imageUrl);
    setAltText(b.altText);
    setRedirectLink(b.redirectLink || "");
    setIsActive(b.isActive);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Local file upload to Data URL helper (Cloudinary / file-based)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      onNotify("Please select a valid image file.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
        if (!altText) {
          setAltText(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageUrl.trim()) {
      onNotify("Banner image URL or file is required.", "error");
      return;
    }
    if (!altText.trim()) {
      onNotify("Alt text is required for accessibility.", "error");
      return;
    }

    startTransition(async () => {
      const payload: BannerFormData = {
        imageUrl: imageUrl.trim(),
        altText: altText.trim(),
        redirectLink: redirectLink.trim(),
        isActive,
      };

      if (editingId) {
        const res = await updateBanner(editingId, payload);
        if (res.success) {
          setBanners((prev) =>
            prev.map((b) =>
              b.id === editingId
                ? {
                    ...b,
                    ...payload,
                    isActive,
                    updatedAt: new Date().toISOString(),
                  }
                : b
            )
          );
          onNotify(res.message || "Banner updated successfully.", "success");
          resetForm();
        } else {
          onNotify(res.message || "Failed to update banner.", "error");
        }
      } else {
        const res = await createBanner(payload);
        if (res.success && res.id) {
          const newBanner: BannerItem = {
            id: res.id,
            ...payload,
            isActive: payload.isActive ?? true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          setBanners((prev) => [newBanner, ...prev]);
          onNotify(res.message || "Banner created successfully.", "success");
          resetForm();
        } else {
          onNotify(res.message || "Failed to create banner.", "error");
        }
      }
    });
  };

  const handleToggle = (id: string) => {
    startTransition(async () => {
      const res = await toggleBannerStatus(id);
      if (res.success && res.isActive !== undefined) {
        setBanners((prev) =>
          prev.map((b) => (b.id === id ? { ...b, isActive: res.isActive! } : b))
        );
        onNotify(res.message || "Banner status updated.", "success");
      } else {
        onNotify(res.message || "Failed to toggle status.", "error");
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this banner?")) return;

    startTransition(async () => {
      const res = await deleteBanner(id);
      if (res.success) {
        setBanners((prev) => prev.filter((b) => b.id !== id));
        onNotify("Banner deleted successfully.", "success");
        if (editingId === id) resetForm();
      } else {
        onNotify(res.message || "Failed to delete banner.", "error");
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* ── Form Section ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {editingId ? "Edit Hero Banner" : "Upload New Banner"}
            </h2>
            <p className="text-xs text-gray-500">
              Banners display prominently at the top of student dashboards in an auto-sliding carousel.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-gray-500 hover:text-gray-800 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left side: Inputs */}
            <div className="space-y-4">
              <div>
                <label htmlFor="banner-img" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                  Image URL (Cloudinary / Hosted CDN) <span className="text-red-500">*</span>
                </label>
                <input
                  id="banner-img"
                  type="url"
                  placeholder="https://res.cloudinary.com/... or https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  disabled={isPending}
                />
              </div>

              {/* Local File Picker Fallback */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                  Or Upload Local Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                  disabled={isPending}
                />
              </div>

              <div>
                <label htmlFor="banner-alt" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                  Alt Text & Heading <span className="text-red-500">*</span>
                </label>
                <input
                  id="banner-alt"
                  type="text"
                  required
                  placeholder="e.g. Annual Campus Hackathon 2026 Registrations Open"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  disabled={isPending}
                />
              </div>

              <div>
                <label htmlFor="banner-link" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                  Redirect Link <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <input
                  id="banner-link"
                  type="text"
                  placeholder="e.g. /events/hackathon or https://..."
                  value={redirectLink}
                  onChange={(e) => setRedirectLink(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  disabled={isPending}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  id="banner-active"
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                  disabled={isPending}
                />
                <label htmlFor="banner-active" className="text-xs font-medium text-gray-700 select-none">
                  Set banner as active immediately in student carousel
                </label>
              </div>
            </div>

            {/* Right side: Live Preview Box */}
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Live Banner Preview
              </span>
              <div className="flex-1 rounded-xl border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center p-4 relative overflow-hidden min-h-[180px]">
                {imageUrl ? (
                  <div className="w-full h-full relative rounded-lg overflow-hidden group">
                    <img
                      src={imageUrl}
                      alt={altText || "Preview"}
                      className="w-full h-44 object-cover rounded-lg shadow-sm"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3">
                      <p className="text-xs font-semibold text-white drop-shadow truncate">
                        {altText || "Banner Caption"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-400 space-y-1">
                    <svg className="mx-auto h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                    </svg>
                    <p className="text-xs font-medium">Enter an image URL or upload to preview</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isPending || !imageUrl.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-60 transition"
            >
              {isPending ? (
                <span>Saving...</span>
              ) : editingId ? (
                <span>Save Banner Changes</span>
              ) : (
                <span>Add Banner to Carousel</span>
              )}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ── Table Section ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-gray-900 text-sm">
            Configured Banners ({banners.length})
          </h3>
          <span className="text-xs text-gray-500">
            {banners.filter((b) => b.isActive).length} currently active on dashboard
          </span>
        </div>

        {banners.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50/75 text-[11px] uppercase tracking-wider text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">Preview</th>
                  <th className="px-6 py-3 font-semibold">Alt Text & Details</th>
                  <th className="px-6 py-3 font-semibold">Link</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {banners.map((b) => (
                  <tr key={b.id} className="hover:bg-gray-50/60 transition">
                    <td className="px-6 py-3 whitespace-nowrap">
                      <img
                        src={b.imageUrl}
                        alt={b.altText}
                        className="h-12 w-20 object-cover rounded-lg border border-gray-200 bg-gray-100"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    </td>
                    <td className="px-6 py-3 max-w-xs">
                      <p className="font-semibold text-gray-900 truncate" title={b.altText}>
                        {b.altText}
                      </p>
                      <p className="text-[11px] text-gray-400 font-mono truncate" title={b.imageUrl}>
                        {b.imageUrl}
                      </p>
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap text-xs text-gray-500">
                      {b.redirectLink ? (
                        <a
                          href={b.redirectLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:underline max-w-[150px] truncate inline-block"
                        >
                          {b.redirectLink}
                        </a>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      <button
                        onClick={() => handleToggle(b.id)}
                        disabled={isPending}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                          b.isActive
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            : "bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            b.isActive ? "bg-emerald-500" : "bg-gray-400"
                          }`}
                        />
                        {b.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap text-right space-x-2">
                      <button
                        onClick={() => handleEditClick(b)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                        disabled={isPending}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="text-xs font-semibold text-red-600 hover:text-red-800 hover:underline"
                        disabled={isPending}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-gray-500">
            No banners uploaded yet. Add a banner above to start displaying announcement carousels.
          </div>
        )}
      </div>
    </div>
  );
}

