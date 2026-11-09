"use client";

import { useState, useTransition } from "react";
import ToastContainer, { ToastMessage } from "@/components/admin/Toast";
import {
  createResource,
  updateResource,
  deleteResource,
  AdminResourceItem,
  ResourceFormData,
} from "@/app/actions/admin-resources";
import { ResourceType } from "@/models/Resource";

interface ResourceManagerProps {
  initialResources: AdminResourceItem[];
}

export default function ResourceManager({ initialResources }: ResourceManagerProps) {
  const [resources, setResources] = useState<AdminResourceItem[]>(initialResources);
  const [isPending, startTransition] = useTransition();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [resourceType, setResourceType] = useState<ResourceType>("Syllabus");
  const [fileUrl, setFileUrl] = useState("");
  const [targetCohort, setTargetCohort] = useState("all");

  const addToast = (message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setResourceType("Syllabus");
    setFileUrl("");
    setTargetCohort("all");
  };

  const handleEditClick = (item: AdminResourceItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setResourceType(item.resourceType);
    setFileUrl(item.fileUrl);
    setTargetCohort(item.targetCohort || "all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Local document file upload fallback
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setFileUrl(reader.result);
        addToast(`Attached local document: ${file.name}`, "info");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      addToast("Resource title is required.", "error");
      return;
    }
    if (!fileUrl.trim()) {
      addToast("File URL or document link is required.", "error");
      return;
    }

    startTransition(async () => {
      const payload: ResourceFormData = {
        title: title.trim(),
        resourceType,
        fileUrl: fileUrl.trim(),
        targetCohort: targetCohort.trim() || "all",
      };

      if (editingId) {
        const res = await updateResource(editingId, payload);
        if (res.success) {
          setResources((prev) =>
            prev.map((r) =>
              r.id === editingId
                ? {
                    ...r,
                    ...payload,
                    targetCohort: payload.targetCohort || "all",
                    updatedAt: new Date().toISOString(),
                  }
                : r
            )
          );
          addToast(res.message || "Resource updated successfully.", "success");
          resetForm();
        } else {
          addToast(res.message || "Failed to update resource.", "error");
        }
      } else {
        const res = await createResource(payload);
        if (res.success && res.id) {
          const newItem: AdminResourceItem = {
            id: res.id,
            ...payload,
            targetCohort: payload.targetCohort || "all",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          setResources((prev) => [newItem, ...prev]);
          addToast(res.message || "Resource created successfully.", "success");
          resetForm();
        } else {
          addToast(res.message || "Failed to create resource.", "error");
        }
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this resource?")) return;

    startTransition(async () => {
      const res = await deleteResource(id);
      if (res.success) {
        setResources((prev) => prev.filter((r) => r.id !== id));
        addToast("Resource deleted successfully.", "success");
        if (editingId === id) resetForm();
      } else {
        addToast(res.message || "Failed to delete resource.", "error");
      }
    });
  };

  const getTypeBadge = (type: ResourceType) => {
    const styles = {
      Syllabus: "bg-amber-50 text-amber-700 border-amber-200",
      "Academic Calendar": "bg-purple-50 text-purple-700 border-purple-200",
      Notes: "bg-blue-50 text-blue-700 border-blue-200",
      PYQ: "bg-emerald-50 text-emerald-700 border-emerald-200",
    }[type];

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles}`}>
        {type}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Academic Resources Hub</h1>
          <p className="mt-1 text-sm text-gray-500">
            Publish syllabus, academic calendars, lecture notes, and past year question papers (PYQs).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
            {resources.length} Total Resources
          </span>
        </div>
      </div>

      {/* ── Form Section ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {editingId ? "Edit Academic Resource" : "Upload Academic Resource"}
            </h2>
            <p className="text-xs text-gray-500">
              Provide link or upload documents accessible by students in specific cohorts or university-wide.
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
              <label htmlFor="res-title" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Resource Title <span className="text-red-500">*</span>
              </label>
              <input
                id="res-title"
                type="text"
                required
                placeholder="e.g. Data Structures & Algorithms (CS301) — Midterm PYQ 2024"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isPending}
              />
            </div>

            {/* Resource Type Dropdown */}
            <div>
              <label htmlFor="res-type" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Resource Type <span className="text-red-500">*</span>
              </label>
              <select
                id="res-type"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isPending}
              >
                <option value="Syllabus">Syllabus</option>
                <option value="Academic Calendar">Academic Calendar</option>
                <option value="Notes">Notes / Study Material</option>
                <option value="PYQ">PYQ (Past Year Questions)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* File URL or Cloudinary */}
            <div>
              <label htmlFor="res-url" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Document / File Link (Cloudinary, Drive, PDF) <span className="text-red-500">*</span>
              </label>
              <input
                id="res-url"
                type="text"
                required
                placeholder="https://res.cloudinary.com/... or Google Drive URL"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isPending}
              />
            </div>

            {/* Local File Selector Fallback */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Or Attach Local PDF / Document
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                onChange={handleFileUpload}
                className="w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                disabled={isPending}
              />
            </div>
          </div>

          {/* Target Cohort & Submit */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-end">
            <div>
              <label htmlFor="res-cohort" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Target Cohort / Filter
              </label>
              <input
                id="res-cohort"
                type="text"
                placeholder='Enter "all" or specific branch (e.g. Computer Science & Engineering)'
                value={targetCohort}
                onChange={(e) => setTargetCohort(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isPending}
              />
              <p className="mt-1 text-[11px] text-gray-400">
                Use "all" for university-wide items (e.g. Academic Calendar), or branch name for semester-specific files.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={isPending}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-60 transition"
              >
                {isPending ? (
                  <span>Saving...</span>
                ) : editingId ? (
                  <span>Update Resource</span>
                ) : (
                  <span>Upload & Publish Resource</span>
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
          </div>
        </form>
      </div>

      {/* ── Table Section ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-gray-900 text-sm">
            All Uploaded Resources ({resources.length})
          </h3>
          <span className="text-xs text-gray-500">Sorted by newest first</span>
        </div>

        {resources.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50/75 text-[11px] uppercase tracking-wider text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">Title</th>
                  <th className="px-6 py-3 font-semibold">Type</th>
                  <th className="px-6 py-3 font-semibold">Target Cohort</th>
                  <th className="px-6 py-3 font-semibold">Date</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {resources.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/60 transition">
                    <td className="px-6 py-4 max-w-sm">
                      <p className="font-semibold text-gray-900 truncate" title={item.title}>
                        {item.title}
                      </p>
                      <a
                        href={item.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-indigo-600 hover:underline flex items-center gap-1 mt-0.5"
                      >
                        <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                        </svg>
                        <span>Open Document Link</span>
                      </a>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getTypeBadge(item.resourceType)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                        {item.targetCohort}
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
            No academic resources uploaded yet. Fill out the form above to post syllabus, notes, or past papers.
          </div>
        )}
      </div>
    </div>
  );
}

