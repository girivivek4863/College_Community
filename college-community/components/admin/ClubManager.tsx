"use client";

import { useState, useTransition } from "react";
import ToastContainer, { ToastMessage } from "@/components/admin/Toast";
import { ClubCategory, ClubData, CLUB_CATEGORIES } from "@/types/club";
import { createClub, editClub, deleteClub } from "@/app/actions/admin-clubs";

interface ClubManagerProps {
  initialClubs: ClubData[];
}

export default function ClubManager({ initialClubs }: ClubManagerProps) {
  const [clubs, setClubs] = useState<ClubData[]>(initialClubs);
  const [isPending, startTransition] = useTransition();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ClubCategory>("Tech");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [membershipCriteria, setMembershipCriteria] = useState("");

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  const addToast = (message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setCategory("Tech");
    setBannerImageUrl("");
    setMembershipCriteria("");
  };

  const handleEditClick = (club: ClubData) => {
    setEditingId(club.id);
    setName(club.name);
    setDescription(club.description);
    setCategory(club.category);
    setBannerImageUrl(club.bannerImageUrl);
    setMembershipCriteria(club.membershipCriteria || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
    addToast(`Editing "${club.name}"`, "info");
  };

  // Local file upload fallback (turns into base64 Data URL or Cloudinary URL)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      addToast("Please select a valid image file (PNG, JPG, WEBP).", "error");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setBannerImageUrl(reader.result);
        addToast(`Attached banner: ${file.name}`, "info");
      }
    };
    reader.readAsDataURL(file);
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      addToast("Club name is required.", "error");
      return;
    }
    if (!description.trim()) {
      addToast("Club description is required.", "error");
      return;
    }
    if (!bannerImageUrl.trim()) {
      addToast("Banner image URL or upload is required.", "error");
      return;
    }

    startTransition(async () => {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        category,
        bannerImageUrl: bannerImageUrl.trim(),
        membershipCriteria: membershipCriteria.trim(),
      };

      if (editingId) {
        const res = await editClub(editingId, payload);
        if (res.success && res.club) {
          setClubs((prev) =>
            prev.map((c) => (c.id === editingId ? { ...res.club!, memberCount: c.memberCount } : c))
          );
          addToast(res.message, "success");
          resetForm();
        } else {
          addToast(res.message || "Failed to update club.", "error");
        }
      } else {
        const res = await createClub(payload);
        if (res.success && res.club) {
          setClubs((prev) => [res.club!, ...prev]);
          addToast(res.message, "success");
          resetForm();
        } else {
          addToast(res.message || "Failed to create club.", "error");
        }
      }
    });
  };

  // Delete Handler
  const handleDelete = (id: string, clubName: string) => {
    if (!confirm(`Are you sure you want to delete the club "${clubName}"? All memberships will be removed.`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteClub(id);
      if (res.success) {
        setClubs((prev) => prev.filter((c) => c.id !== id));
        addToast(res.message, "success");
        if (editingId === id) resetForm();
      } else {
        addToast(res.message, "error");
      }
    });
  };

  // Filtered List
  const filteredClubs = clubs.filter((c) => {
    const matchesCategory = categoryFilter === "All" || c.category === categoryFilter;
    const matchesSearch =
      searchQuery === "" ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.membershipCriteria && c.membershipCriteria.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const totalMembersAcrossClubs = clubs.reduce((acc, c) => acc + c.memberCount, 0);

  const getCategoryBadge = (cat: ClubCategory) => {
    switch (cat) {
      case "Tech":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "Cultural":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Creative":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "Sports":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-8">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* ── Summary KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Total Clubs &amp; Societies</p>
              <p className="text-xl font-extrabold text-gray-900">{clubs.length}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Student Memberships</p>
              <p className="text-xl font-extrabold text-gray-900">{totalMembersAcrossClubs}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.14 6.344a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Active Categories</p>
              <p className="text-xl font-extrabold text-gray-900">{CLUB_CATEGORIES.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Club Create / Edit Form ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-gray-100 bg-gray-50/70 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-indigo-600 animate-pulse" />
            <h2 className="font-bold text-gray-900 text-base">
              {editingId ? "Edit Club / Society" : "Create New Club or Society"}
            </h2>
          </div>
          {editingId && (
            <button
              onClick={resetForm}
              className="text-xs font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-200 px-3 py-1.5 rounded-lg shadow-xs hover:bg-gray-50 transition"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Club Name */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                Club Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Google Developer Student Club (GDSC)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none transition"
                required
              />
            </div>

            {/* Category Dropdown */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ClubCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none bg-white transition"
              >
                {CLUB_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the club's mission, regular activities, workshops, hackathons, or competitions..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none transition"
              required
            />
          </div>

          {/* Membership Criteria (Optional) */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
              Membership Criteria / Joining Rules <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={membershipCriteria}
              onChange={(e) => setMembershipCriteria(e.target.value)}
              placeholder="e.g. Open to all students, or Requires interest in web/mobile development, etc."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none transition"
            />
          </div>

          {/* Banner Image URL & Uploader */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
              Banner Image (Cloudinary URL or Upload) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={bannerImageUrl}
              onChange={(e) => setBannerImageUrl(e.target.value)}
              placeholder="Paste Cloudinary URL or pick a file below"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none transition"
              required
            />

            <div className="mt-2.5 flex items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 transition">
                <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                Choose Local Banner File
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {bannerImageUrl && (
                <button
                  type="button"
                  onClick={() => setBannerImageUrl("")}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Clear banner
                </button>
              )}
            </div>

            {bannerImageUrl && (
              <div className="mt-3 relative h-36 w-full max-w-md rounded-xl overflow-hidden border border-gray-200">
                <img src={bannerImageUrl} alt="Banner Preview" className="h-full w-full object-cover" />
              </div>
            )}
          </div>

          {/* Form Submit Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-gray-100 rounded-xl transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 disabled:opacity-50 transition flex items-center gap-2"
            >
              {isPending && (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {editingId ? "Update Club Details" : "Create Club"}
            </button>
          </div>
        </form>
      </div>

      {/* ── Existing Clubs Table & Filter ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-6 border-b border-gray-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">Campus Clubs &amp; Societies Directory</h2>
              <p className="text-xs text-gray-500">
                Review active clubs, inspect student member counts, and edit club information.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[260px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search club name or description..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
              <svg
                className="w-4 h-4 text-gray-400 absolute left-3 top-2.5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {["All", ...CLUB_CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 transition ${
                  categoryFilter === cat
                    ? "bg-gray-900 text-white shadow-xs"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Clubs Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-left text-xs">
            <thead className="bg-gray-50/80 text-gray-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Club &amp; Banner</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Members</th>
                <th className="py-3.5 px-4">Joining Criteria</th>
                <th className="py-3.5 px-4">Created</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filteredClubs.length > 0 ? (
                filteredClubs.map((club) => (
                  <tr key={club.id} className="hover:bg-gray-50/60 transition">
                    {/* Club & Banner */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 rounded-xl bg-gray-100 overflow-hidden shrink-0 border border-gray-200">
                          <img src={club.bannerImageUrl} alt={club.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0 max-w-sm">
                          <p className="font-bold text-gray-900 text-sm truncate" title={club.name}>
                            {club.name}
                          </p>
                          <p className="text-[11px] text-gray-500 line-clamp-1" title={club.description}>
                            {club.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-md font-bold text-xs border ${getCategoryBadge(club.category)}`}>
                        {club.category}
                      </span>
                    </td>

                    {/* Members */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-bold text-gray-800 bg-gray-100 px-2.5 py-1 rounded-lg">
                        <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                        </svg>
                        {club.memberCount} {club.memberCount === 1 ? "Member" : "Members"}
                      </span>
                    </td>

                    {/* Joining Criteria */}
                    <td className="py-3.5 px-4 max-w-xs truncate text-gray-600" title={club.membershipCriteria || "Open to all"}>
                      {club.membershipCriteria || "Open to all"}
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-gray-500">
                      {new Date(club.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEditClick(club)}
                          className="px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 rounded-lg border border-indigo-200 transition"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(club.id, club.name)}
                          disabled={isPending}
                          className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500 text-xs">
                    No clubs or societies match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

