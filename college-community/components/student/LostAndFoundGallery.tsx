"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { ItemCategory, ItemData, ItemStatus, ITEM_CATEGORIES } from "@/types/item";
import { createLostFoundItem, markItemAsResolvedByStudent } from "@/app/actions/lost-and-found";

interface LostAndFoundGalleryProps {
  initialItems: ItemData[];
  currentUserId?: string;
  studentName?: string;
}

export default function LostAndFoundGallery({
  initialItems,
  currentUserId,
  studentName,
}: LostAndFoundGalleryProps) {
  const [items, setItems] = useState<ItemData[]>(initialItems);
  const [statusFilter, setStatusFilter] = useState<"All" | "Lost" | "Found">("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"Lost" | "Found">("Lost");
  const [category, setCategory] = useState<ItemCategory>("Electronics");
  const [location, setLocation] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [contactInfo, setContactInfo] = useState("");

  // Revealed contacts map { [itemId]: boolean }
  const [revealedContacts, setRevealedContacts] = useState<Record<string, boolean>>({});

  const toggleRevealContact = (id: string) => {
    setRevealedContacts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStatus("Lost");
    setCategory("Electronics");
    setLocation("");
    setImageUrl("");
    setContactInfo("");
    setFeedback(null);
  };

  // Local file upload fallback (turns into base64 Data URL or Cloudinary URL)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFeedback({ type: "error", text: "Please select a valid image file (PNG, JPG, WEBP)." });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
        if (!title) {
          setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !description.trim() || !location.trim()) {
      setFeedback({ type: "error", text: "Please fill in all required fields (Title, Location, Description)." });
      return;
    }

    startTransition(async () => {
      setFeedback(null);
      const res = await createLostFoundItem({
        title: title.trim(),
        description: description.trim(),
        status,
        category,
        location: location.trim(),
        imageUrl: imageUrl.trim() || undefined,
        contactInfo: contactInfo.trim() || undefined,
      });

      if (res.success && res.item) {
        setItems((prev) => [res.item!, ...prev]);
        setFeedback({ type: "success", text: res.message });
        setTimeout(() => {
          setIsModalOpen(false);
          resetForm();
        }, 1200);
      } else {
        setFeedback({ type: "error", text: res.message || "Failed to submit report." });
      }
    });
  };

  const handleResolveItem = (id: string) => {
    if (!confirm("Are you sure you want to mark this item as resolved? It will be removed from the active gallery.")) {
      return;
    }

    startTransition(async () => {
      const res = await markItemAsResolvedByStudent(id);
      if (res.success) {
        setItems((prev) => prev.filter((item) => item.id !== id));
      } else {
        alert(res.message);
      }
    });
  };

  // Filter items
  const filteredItems = items.filter((item) => {
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;
    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesSearch =
      searchQuery === "" ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const lostCount = items.filter((i) => i.status === "Lost").length;
  const foundCount = items.filter((i) => i.status === "Found").length;

  return (
    <div className="space-y-8">
      {/* ── Top Bar with Actions & Stats ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Campus Lost &amp; Found
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Community board to help recover lost belongings and report items found on campus.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md shadow-indigo-600/20 transition shrink-0"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Report Lost or Found Item
        </button>
      </div>

      {/* ── Search & Filter Controls ── */}
      <div className="bg-white rounded-2xl border border-gray-200/90 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by keyword, item name, or location (e.g. 'Lab 3', 'AirPods')..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
            />
            <svg
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-3"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 bg-gray-100/90 p-1 rounded-xl shrink-0 self-start sm:self-auto">
            <button
              onClick={() => setStatusFilter("All")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                statusFilter === "All"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              All ({items.length})
            </button>
            <button
              onClick={() => setStatusFilter("Lost")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === "Lost"
                  ? "bg-rose-600 text-white shadow-xs"
                  : "text-rose-600 hover:bg-rose-50"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />
              Lost ({lostCount})
            </button>
            <button
              onClick={() => setStatusFilter("Found")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === "Found"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-emerald-700 hover:bg-emerald-50"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Found ({foundCount})
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1 border-t border-gray-100">
          <span className="text-xs font-semibold text-gray-400 shrink-0 mr-1">Categories:</span>
          {["All", ...ITEM_CATEGORIES].map((cat) => {
            const count =
              cat === "All"
                ? items.length
                : items.filter((i) => i.category === cat).length;
            const isSelected = categoryFilter === cat;

            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg shrink-0 transition ${
                  isSelected
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Active Items Grid Gallery ── */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const isRevealed = !!revealedContacts[item.id];
            const isReporter = currentUserId && item.reportedById === currentUserId;
            const formattedDate = new Date(item.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-gray-200/90 bg-white shadow-xs hover:shadow-md hover:border-indigo-200 transition-all overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* Image Container with Consistent Aspect Ratio */}
                  <div className="relative h-48 sm:h-52 w-full bg-gray-100 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover group-hover:scale-103 transition duration-300"
                    />

                    {/* Status Badge (Overlay) */}
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide shadow-sm backdrop-blur-md ${
                          item.status === "Lost"
                            ? "bg-rose-600 text-white"
                            : "bg-emerald-600 text-white"
                        }`}
                      >
                        {item.status === "Lost" ? "● LOST" : "✓ FOUND"}
                      </span>
                    </div>

                    {/* Category Badge (Overlay) */}
                    <div className="absolute top-3 right-3">
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/90 backdrop-blur-md text-gray-800 shadow-sm border border-white/40">
                        {item.category}
                      </span>
                    </div>
                  </div>

                  {/* Body Details */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                        </svg>
                        {formattedDate}
                      </span>
                      <span>By: <strong className="text-gray-700 font-semibold">{item.reportedBy}</strong></span>
                    </div>

                    <h3 className="font-extrabold text-gray-900 text-base leading-snug line-clamp-1 group-hover:text-indigo-600 transition" title={item.title}>
                      {item.title}
                    </h3>

                    <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed" title={item.description}>
                      {item.description}
                    </p>

                    {/* Location Badge */}
                    <div className="flex items-center gap-1.5 text-xs text-gray-700 bg-gray-50 border border-gray-100 p-2 rounded-xl">
                      <svg className="w-4 h-4 text-indigo-600 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                      </svg>
                      <span className="truncate font-medium">
                        Location: <strong className="font-semibold text-gray-900">{item.location}</strong>
                      </span>
                    </div>

                    {/* Revealed Contact Section */}
                    {isRevealed && (
                      <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs space-y-1.5 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-indigo-900 uppercase tracking-wide text-[10px]">
                            Direct Reporter Contact
                          </span>
                          <span className="text-[10px] text-indigo-600 font-mono">
                            {item.reportedBy}
                          </span>
                        </div>
                        <p className="font-medium text-gray-800 text-xs break-all bg-white p-2 rounded-lg border border-indigo-100 select-all">
                          {item.contactInfo || "No extra contact provided. Check university registry or coordinate via campus desk."}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          Please verify ownership details with the reporter before handing over items.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between gap-2">
                  {/* Action Button: Reveal Contact */}
                  <button
                    onClick={() => toggleRevealContact(item.id)}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      isRevealed
                        ? "bg-gray-200 text-gray-800 hover:bg-gray-300"
                        : item.status === "Lost"
                        ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white"
                    }`}
                  >
                    {isRevealed ? (
                      "Hide Contact"
                    ) : item.status === "Lost" ? (
                      <>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                        </svg>
                        I Found This (Contact)
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                        </svg>
                        Claim as Mine (Contact)
                      </>
                    )}
                  </button>

                  {/* If current student reported it, allow marking as resolved */}
                  {isReporter && (
                    <button
                      onClick={() => handleResolveItem(item.id)}
                      className="py-2 px-3 text-xs font-semibold rounded-xl bg-gray-100 hover:bg-emerald-50 hover:text-emerald-700 text-gray-600 border border-gray-200 transition shrink-0"
                      title="Mark as resolved (item recovered)"
                    >
                      Resolve ✓
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-12 text-center">
          <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-gray-900">No items match your query</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
            {searchQuery || statusFilter !== "All" || categoryFilter !== "All"
              ? "Try resetting filters or searching for different keywords."
              : "No lost or found items reported currently. Report an item if you lost or found something!"}
          </p>
          <div className="mt-5">
            <button
              onClick={() => {
                setStatusFilter("All");
                setCategoryFilter("All");
                setSearchQuery("");
                setIsModalOpen(true);
              }}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition"
            >
              Report an Item
            </button>
          </div>
        </div>
      )}

      {/* ── Report Item Modal ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-bold text-gray-900">Report an Item</h2>
                <p className="text-xs text-gray-500">Provide details to help return or recover the item.</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                &times;
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {feedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium ${
                    feedback.type === "success"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* Status Segmented Buttons (Lost vs Found) */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                  Report Type <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setStatus("Lost")}
                    className={`py-2.5 px-4 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-2 ${
                      status === "Lost"
                        ? "bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-200"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <span>● I Lost an Item</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus("Found")}
                    className={`py-2.5 px-4 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-2 ${
                      status === "Found"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-200"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <span>✓ I Found an Item</span>
                  </button>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">
                  Item Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Blue boAt Airdopes 141 or Black leather wallet"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                  required
                />
              </div>

              {/* Category & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ItemCategory)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none bg-white"
                  >
                    {ITEM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">
                    Location <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Central Library 2nd Floor or CS Lab 2"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                    required
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">
                  Description & Distinguishing Features <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe color, brand, stickers, scratches, contents, or where it was handed in..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                  required
                />
              </div>

              {/* Image Upload / URL */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">
                  Item Image (Cloudinary URL or Upload)
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Paste Cloudinary / image URL or choose a file below"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                />

                <div className="mt-2 flex items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 transition">
                    <svg className="w-3.5 h-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                    Choose Photo File
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Clear image
                    </button>
                  )}
                </div>

                {imageUrl && (
                  <div className="mt-2.5 relative h-28 w-28 rounded-xl overflow-hidden border border-gray-200">
                    <img src={imageUrl} alt="Item preview" className="h-full w-full object-cover" />
                  </div>
                )}
              </div>

              {/* Contact Info */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">
                  Direct Contact Info <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="e.g. WhatsApp: +91 9876543210 or email@college.edu"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                />
                <p className="mt-1 text-[11px] text-gray-400">
                  Revealed only when a student clicks &quot;I Found This&quot; or &quot;Claim as Mine&quot;.
                </p>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-gray-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 disabled:opacity-50 transition flex items-center gap-2"
                >
                  {isPending && (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  Submit Item Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

