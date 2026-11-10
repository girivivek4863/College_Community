"use client";

import { useState, useTransition } from "react";
import ToastContainer, { ToastMessage } from "@/components/admin/Toast";
import { ItemCategory, ItemData, ItemStatus, ITEM_CATEGORIES, ITEM_STATUSES } from "@/types/item";
import { deleteItemByAdmin, updateItemStatusByAdmin } from "@/app/actions/admin-lost-and-found";

interface LostAndFoundModerationProps {
  initialItems: ItemData[];
}

export default function LostAndFoundModeration({ initialItems }: LostAndFoundModerationProps) {
  const [items, setItems] = useState<ItemData[]>(initialItems);
  const [isPending, startTransition] = useTransition();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const addToast = (message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Change Status
  const handleStatusChange = (id: string, newStatus: ItemStatus) => {
    startTransition(async () => {
      const res = await updateItemStatusByAdmin(id, newStatus);
      if (res.success) {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
        );
        addToast(res.message, "success");
      } else {
        addToast(res.message, "error");
      }
    });
  };

  // Delete Item
  const handleDelete = (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete reported item "${title}"?`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteItemByAdmin(id);
      if (res.success) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        addToast(res.message, "success");
      } else {
        addToast(res.message, "error");
      }
    });
  };

  // Filtered List
  const filteredItems = items.filter((item) => {
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;
    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesSearch =
      searchQuery === "" ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.reportedBy.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const totalLost = items.filter((i) => i.status === "Lost").length;
  const totalFound = items.filter((i) => i.status === "Found").length;
  const totalResolved = items.filter((i) => i.status === "Resolved").length;

  return (
    <div className="space-y-8">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* ── Summary Stats ── */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase">Total Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-gray-900">{items.length}</p>
        </div>

        <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-5 shadow-xs">
          <p className="text-xs font-semibold text-rose-700 uppercase">Active Lost Items</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{totalLost}</p>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-5 shadow-xs">
          <p className="text-xs font-semibold text-emerald-700 uppercase">Active Found Items</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{totalFound}</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase">Resolved Cases</p>
          <p className="mt-1 text-2xl font-extrabold text-gray-700">{totalResolved}</p>
        </div>
      </div>

      {/* ── Moderation Table & Filter Bar ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        {/* Table Filter Header */}
        <div className="p-6 border-b border-gray-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">Moderation Feed</h2>
              <p className="text-xs text-gray-500">
                Inspect, verify, resolve, or delete reported lost and found items.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[260px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item, location, student..."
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

          {/* Status & Category Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-xs font-semibold text-gray-400 mr-1">Status:</span>
              {["All", ...ITEM_STATUSES].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 transition ${
                    statusFilter === s
                      ? "bg-gray-900 text-white shadow-xs"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-xs font-semibold text-gray-400 mr-1">Category:</span>
              {["All", ...ITEM_CATEGORIES].map((c) => (
                <button
                  key={c}
                  onClick={() => setCategoryFilter(c)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg shrink-0 transition ${
                    categoryFilter === c
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-left text-xs">
            <thead className="bg-gray-50/80 text-gray-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Item &amp; Photo</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Reported By</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/60 transition">
                    {/* Item & Photo */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-xl bg-gray-100 overflow-hidden shrink-0 border border-gray-200">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-gray-400 text-[10px]">
                              No pic
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 max-w-xs">
                          <p className="font-bold text-gray-900 truncate" title={item.title}>
                            {item.title}
                          </p>
                          <p className="text-[11px] text-gray-500 line-clamp-1" title={item.description}>
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value as ItemStatus)}
                        disabled={isPending}
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border outline-none cursor-pointer ${
                          item.status === "Lost"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : item.status === "Found"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-gray-100 text-gray-600 border-gray-200"
                        }`}
                      >
                        <option value="Lost">Lost</option>
                        <option value="Found">Found</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                        {item.category}
                      </span>
                    </td>

                    {/* Location */}
                    <td className="py-3.5 px-4 max-w-[160px] truncate text-gray-700" title={item.location}>
                      {item.location}
                    </td>

                    {/* Reported By & Contact */}
                    <td className="py-3.5 px-4">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">{item.reportedBy}</p>
                        <p className="text-[11px] text-gray-500 font-mono truncate" title={item.contactInfo}>
                          {item.contactInfo || "No direct phone/mail"}
                        </p>
                      </div>
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-gray-500">
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        {item.status !== "Resolved" ? (
                          <button
                            onClick={() => handleStatusChange(item.id, "Resolved")}
                            className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition"
                            title="Mark resolved"
                          >
                            Resolve
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(item.id, "Lost")}
                            className="px-2.5 py-1 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                            title="Re-open item"
                          >
                            Reopen
                          </button>
                        )}

                        <button
                          onClick={() => handleDelete(item.id, item.title)}
                          disabled={isPending}
                          className="px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition"
                          title="Delete spam or offensive item"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500 text-xs">
                    No reported items found matching your filters.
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

