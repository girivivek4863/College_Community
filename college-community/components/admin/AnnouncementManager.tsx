"use client";

import { useState, useTransition } from "react";
import {
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  AnnouncementFormData,
  AdminAnnouncementItem,
} from "@/app/actions/admin-content";
import { AnnouncementType } from "@/models/Announcement";
import CascadingScopeSelector from "@/components/admin/CascadingScopeSelector";
import type { AcademicDeptOption } from "@/types/audience";
import type { ScopeFormValues } from "@/lib/audience";

interface AnnouncementManagerProps {
  initialAnnouncements: AdminAnnouncementItem[];
  departments: AcademicDeptOption[];
  onNotify: (message: string, type: "success" | "error" | "info") => void;
}

const defaultScope: ScopeFormValues = {
  departmentIds: [],
  departmentNames: [],
  courseIds: [],
  courseNames: [],
  semesterIds: [],
  semesterNames: [],
  sectionIds: [],
  sectionNames: [],
};

export default function AnnouncementManager({
  initialAnnouncements,
  departments,
  onNotify,
}: AnnouncementManagerProps) {
  const [items, setItems] = useState<AdminAnnouncementItem[]>(initialAnnouncements);
  const [isPending, startTransition] = useTransition();

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<AnnouncementType>("General");
  const [scopeValues, setScopeValues] = useState<ScopeFormValues>(defaultScope);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setType("General");
    setScopeValues(defaultScope);
  };

  const handleEditClick = (item: AdminAnnouncementItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setType(item.type);

    if (item.targetScope) {
      setScopeValues({
        departmentIds:
          item.targetScope.departmentIds ||
          (item.targetScope.departmentId ? [item.targetScope.departmentId] : []),
        departmentNames:
          item.targetScope.departmentNames ||
          (item.targetScope.departmentName ? [item.targetScope.departmentName] : []),
        courseIds:
          item.targetScope.courseIds ||
          (item.targetScope.courseId ? [item.targetScope.courseId] : []),
        courseNames:
          item.targetScope.courseNames ||
          (item.targetScope.courseName ? [item.targetScope.courseName] : []),
        semesterIds: item.targetScope.semesterIds || [],
        semesterNames: item.targetScope.semesterNames || [],
        sectionIds:
          item.targetScope.sectionIds ||
          (item.targetScope.sectionId ? [item.targetScope.sectionId] : []),
        sectionNames:
          item.targetScope.sectionNames ||
          (item.targetScope.sectionName ? [item.targetScope.sectionName] : []),
      });
    } else {
      setScopeValues(defaultScope);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) {
      onNotify("Title and description are required.", "error");
      return;
    }

    startTransition(async () => {
      const payload: AnnouncementFormData = {
        title: title.trim(),
        description: description.trim(),
        type,
        scope: scopeValues,
      };

      const computedLabel =
        scopeValues.departmentNames?.length > 0
          ? `${scopeValues.departmentNames.join(", ")}${
              scopeValues.courseNames?.length > 0
                ? ` › ${scopeValues.courseNames.join(", ")}`
                : " — All Courses"
            }`
          : "All Students";

      if (editingId) {
        const res = await updateAnnouncement(editingId, payload);
        if (res.success) {
          setItems((prev) =>
            prev.map((item) =>
              item.id === editingId
                ? {
                    ...item,
                    title: payload.title,
                    description: payload.description,
                    type: payload.type,
                    targetScopeLabel: computedLabel,
                    updatedAt: new Date().toISOString(),
                  }
                : item
            )
          );
          onNotify(res.message || "Announcement updated successfully.", "success");
          resetForm();
        } else {
          onNotify(res.message || "Failed to update announcement.", "error");
        }
      } else {
        const res = await createAnnouncement(payload);
        if (res.success && res.id) {
          const newItem: AdminAnnouncementItem = {
            id: res.id,
            title: payload.title,
            description: payload.description,
            type: payload.type,
            targetScopeLabel: computedLabel,
            targetCohort: "all",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          setItems((prev) => [newItem, ...prev]);
          onNotify(res.message || "Announcement published successfully.", "success");
          resetForm();
        } else {
          onNotify(res.message || "Failed to publish announcement.", "error");
        }
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) return;

    startTransition(async () => {
      const res = await deleteAnnouncement(id);
      if (res.success) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        onNotify("Announcement deleted successfully.", "success");
        if (editingId === id) resetForm();
      } else {
        onNotify(res.message || "Failed to delete announcement.", "error");
      }
    });
  };

  // Color-coded badge helper
  const getTypeBadge = (announcementType: AnnouncementType) => {
    const styles = {
      Urgent: "bg-red-50 text-red-700 border-red-200 ring-red-500/10",
      Exam: "bg-blue-50 text-blue-700 border-blue-200 ring-blue-500/10",
      Event: "bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/10",
      General: "bg-gray-100 text-gray-700 border-gray-200 ring-gray-500/10",
    }[announcementType];

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ring-1 ring-inset ${styles}`}
      >
        {announcementType}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* ── Form Section ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {editingId ? "Edit Announcement" : "Publish New Announcement"}
            </h2>
            <p className="text-xs text-gray-500">
              Broadcast critical notices, exam updates, or campus events to students.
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Title (2 cols) */}
            <div className="md:col-span-2">
              <label htmlFor="ann-title" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Announcement Title <span className="text-red-500">*</span>
              </label>
              <input
                id="ann-title"
                type="text"
                required
                placeholder="e.g. End-Semester Examination Schedule Announced"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isPending}
              />
            </div>

            {/* Type Dropdown */}
            <div>
              <label htmlFor="ann-type" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Type / Urgency <span className="text-red-500">*</span>
              </label>
              <select
                id="ann-type"
                value={type}
                onChange={(e) => setType(e.target.value as AnnouncementType)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isPending}
              >
                <option value="General">General (Informational)</option>
                <option value="Urgent">Urgent (Red Alert)</option>
                <option value="Exam">Exam (Blue Schedule)</option>
                <option value="Event">Event (Green Activity)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="ann-desc" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
              Description / Body <span className="text-red-500">*</span>
            </label>
            <textarea
              id="ann-desc"
              required
              rows={3}
              placeholder="Provide complete details, instructions, venue, or links for students..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              disabled={isPending}
            />
          </div>

          {/* Cascading Target Scope Selector */}
          <CascadingScopeSelector
            departments={departments}
            value={scopeValues}
            onChange={setScopeValues}
            disabled={isPending}
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-60 transition"
            >
              {isPending ? (
                <span>Processing...</span>
              ) : editingId ? (
                <span>Save Changes</span>
              ) : (
                <span>Publish Announcement</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ── Table Section ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-gray-900 text-sm">
            Active Announcements ({items.length})
          </h3>
          <span className="text-xs text-gray-500">Sorted by most recent</span>
        </div>

        {items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50/75 text-[11px] uppercase tracking-wider text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">Title & Content</th>
                  <th className="px-6 py-3 font-semibold">Type</th>
                  <th className="px-6 py-3 font-semibold">Audience</th>
                  <th className="px-6 py-3 font-semibold">Date</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/60 transition">
                    <td className="px-6 py-4 max-w-md">
                      <p className="font-semibold text-gray-900 truncate" title={item.title}>
                        {item.title}
                      </p>
                      <p className="text-xs text-gray-500 line-clamp-1 mt-0.5" title={item.description}>
                        {item.description}
                      </p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getTypeBadge(item.type)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-xs font-medium bg-gray-100 text-gray-800 px-2.5 py-1 rounded-md border border-gray-200/80 inline-block max-w-[200px] truncate" title={item.targetScopeLabel || item.targetCohort || "All Students"}>
                        {item.targetScopeLabel || item.targetCohort || "All Students"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500">
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                      <button
                        onClick={() => handleEditClick(item)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                        disabled={isPending}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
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
            No announcements published yet. Use the form above to post your first announcement.
          </div>
        )}
      </div>
    </div>
  );
}

