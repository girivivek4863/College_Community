"use client";

import { useState, useTransition, useRef, useEffect, useMemo } from "react";
import ToastContainer, { ToastMessage } from "@/components/admin/Toast";
import {
  createResource,
  updateResource,
  deleteResource,
  AdminResourceItem,
  ResourceFormData,
} from "@/app/actions/admin-resources";
import { ResourceType, ExamTerm } from "@/models/Resource";
import CascadingScopeSelector from "@/components/admin/CascadingScopeSelector";
import type { AcademicDeptOption } from "@/types/audience";
import type { ScopeFormValues } from "@/lib/audience";

interface ResourceManagerProps {
  initialResources: AdminResourceItem[];
  departments: AcademicDeptOption[];
  initialSubjects?: string[];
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

export default function ResourceManager({
  initialResources,
  departments,
  initialSubjects = [],
}: ResourceManagerProps) {
  const [resources, setResources] = useState<AdminResourceItem[]>(initialResources);
  const [isPending, startTransition] = useTransition();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // ── Form State ──
  const [editingId, setEditingId] = useState<string | null>(null);
  const [resourceType, setResourceType] = useState<ResourceType | "">("");
  const [title, setTitle] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [subjectInput, setSubjectInput] = useState("");
  const [isSubjectDropdownOpen, setIsSubjectDropdownOpen] = useState(false);
  const [examTerm, setExamTerm] = useState<ExamTerm | "">("");
  const [fileUrl, setFileUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [scopeValues, setScopeValues] = useState<ScopeFormValues>(defaultScope);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const comboboxRef = useRef<HTMLDivElement>(null);

  // Close subject combobox when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (comboboxRef.current && !comboboxRef.current.contains(event.target as Node)) {
        setIsSubjectDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Compute available distinct subjects
  const allAvailableSubjects = useMemo(() => {
    const set = new Set<string>(initialSubjects);
    resources.forEach((r) => {
      if (r.subjectName && r.subjectName.trim()) {
        set.add(r.subjectName.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [initialSubjects, resources]);

  // Filtered subjects based on user search
  const filteredSubjects = useMemo(() => {
    const q = subjectInput.trim().toLowerCase();
    if (!q) return allAvailableSubjects;
    return allAvailableSubjects.filter((s) => s.toLowerCase().includes(q));
  }, [allAvailableSubjects, subjectInput]);

  const exactMatchExists = useMemo(() => {
    const q = subjectInput.trim().toLowerCase();
    return allAvailableSubjects.some((s) => s.toLowerCase() === q);
  }, [allAvailableSubjects, subjectInput]);

  const addToast = (message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const resetForm = () => {
    setEditingId(null);
    setResourceType("");
    setTitle("");
    setSubjectName("");
    setSubjectInput("");
    setIsSubjectDropdownOpen(false);
    setExamTerm("");
    setFileUrl("");
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setScopeValues(defaultScope);
  };

  const handleEditClick = (item: AdminResourceItem) => {
    setEditingId(item.id);
    setResourceType(item.resourceType);
    setTitle(item.title);
    setSubjectName(item.subjectName || "");
    setSubjectInput(item.subjectName || "");
    setExamTerm(item.examTerm || "");
    setFileUrl(item.fileUrl);
    setSelectedFile(null);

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

  // Local document file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check 20MB maximum file size limit
    const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
    if (file.size > MAX_FILE_SIZE) {
      addToast(
        `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 20 MB.`,
        "error"
      );
      e.target.value = "";
      return;
    }

    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
    }

    // Store actual File object
    setSelectedFile(file);
    setFileUrl(""); // Clear manual URL when file is attached
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    addToast(`Attached document: ${file.name} (${sizeMb} MB) — ready for upload`, "info");
  };

  const handleSelectSubject = (sub: string) => {
    setSubjectName(sub);
    setSubjectInput(sub);
    setIsSubjectDropdownOpen(false);
  };

  const handleCreateSubject = (newSubject: string) => {
    const trimmed = newSubject.trim();
    if (!trimmed) return;
    setSubjectName(trimmed);
    setSubjectInput(trimmed);
    setIsSubjectDropdownOpen(false);
    addToast(`Subject "${trimmed}" selected.`, "info");
  };

  const isFormUnlocked = Boolean(resourceType);
  const isSubjectVisible = resourceType === "Notes" || resourceType === "PYQ";
  const isExamTermVisible = resourceType === "PYQ";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!resourceType) {
      addToast("Please select a Resource Type first.", "error");
      return;
    }

    if (!title.trim()) {
      addToast("Resource title is required.", "error");
      return;
    }

    const finalSubject = (subjectName || subjectInput).trim();

    if (isSubjectVisible && !finalSubject) {
      addToast(`Please provide or select a Subject for ${resourceType}.`, "error");
      return;
    }

    if (isExamTermVisible && examTerm !== "Mid" && examTerm !== "End") {
      addToast("Please select an Exam Term ('Mid' or 'End') for PYQ question papers.", "error");
      return;
    }

    if (!selectedFile && !fileUrl.trim()) {
      addToast("File attachment or document link is required.", "error");
      return;
    }

    startTransition(async () => {
      // Build FormData payload for Cloudinary upload
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("resourceType", resourceType);
      formData.append("subjectName", isSubjectVisible ? finalSubject : "");
      formData.append("examTerm", isExamTermVisible ? examTerm : "");

      if (selectedFile) {
        formData.append("file", selectedFile);
      } else {
        formData.append("fileUrl", fileUrl.trim());
      }
      formData.append("scope", JSON.stringify(scopeValues));

      const computedLabel =
        scopeValues.departmentNames?.length > 0
          ? `${scopeValues.departmentNames.join(", ")}${
              scopeValues.courseNames?.length > 0
                ? ` › ${scopeValues.courseNames.join(", ")}`
                : " — All Courses"
            }`
          : "All Students";

      if (editingId) {
        const res = await updateResource(editingId, formData);
        if (res.success) {
          const savedUrl = res.fileUrl || fileUrl;
          setResources((prev) =>
            prev.map((r) =>
              r.id === editingId
                ? {
                    ...r,
                    title: title.trim(),
                    resourceType: resourceType as ResourceType,
                    subjectName: isSubjectVisible ? (res.subjectName || finalSubject) : "",
                    examTerm: isExamTermVisible ? ((res.examTerm || examTerm) as ExamTerm) : null,
                    fileUrl: savedUrl,
                    targetScopeLabel: computedLabel,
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
        const res = await createResource(formData);
        if (res.success && res.id) {
          const savedUrl = res.fileUrl || fileUrl;
          const newItem: AdminResourceItem = {
            id: res.id,
            title: title.trim(),
            resourceType: resourceType as ResourceType,
            subjectName: isSubjectVisible ? (res.subjectName || finalSubject) : "",
            examTerm: isExamTermVisible ? ((res.examTerm || examTerm) as ExamTerm) : null,
            fileUrl: savedUrl,
            targetScopeLabel: computedLabel,
            targetCohort: "all",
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
            Publish syllabus, academic calendars, lecture notes by subject, and PYQs (Mid & End terms).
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
              Select a resource type to unlock specific categorizations, target audience scope, and file attachment.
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ── STEP 1: Resource Type Selector (Master Dependency) ── */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label
                  htmlFor="res-type"
                  className="block text-xs font-bold uppercase tracking-wider text-indigo-900 mb-1"
                >
                  Step 1: Choose Resource Type <span className="text-red-500">*</span>
                </label>
                <p className="text-xs text-indigo-700/80">
                  Selecting a type unlocks document categorization fields and target cohort settings.
                </p>
              </div>

              <div className="w-full sm:w-72">
                <select
                  id="res-type"
                  value={resourceType}
                  onChange={(e) => {
                    const newType = e.target.value as ResourceType | "";
                    setResourceType(newType);
                    if (newType !== "Notes" && newType !== "PYQ") {
                      setSubjectName("");
                      setSubjectInput("");
                    }
                    if (newType !== "PYQ") {
                      setExamTerm("");
                    }
                  }}
                  className="w-full rounded-lg border border-indigo-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-900 shadow-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  disabled={isPending}
                >
                  <option value="">-- Select Resource Type First --</option>
                  <option value="Syllabus">📘 Syllabus</option>
                  <option value="Academic Calendar">📅 Academic Calendar</option>
                  <option value="Notes">📚 Notes / Study Material</option>
                  <option value="PYQ">📝 PYQ (Past Year Question Papers)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Form Lock Notification if no type selected */}
          {!isFormUnlocked && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-800 text-xs">
              <span className="text-base">🔒</span>
              <div>
                <span className="font-bold">Form Locked:</span> Please select a{" "}
                <span className="font-semibold underline">Resource Type</span> above to unlock the title, subject, target cohort, and file upload inputs.
              </div>
            </div>
          )}

          {/* ── STEP 2: Categorization Details (Dynamic based on Type) ── */}
          <div
            className={`space-y-5 transition-opacity duration-200 ${
              !isFormUnlocked ? "opacity-50 pointer-events-none select-none" : ""
            }`}
          >
            {/* Dynamic Subject & Exam Term Row (Revealed for Notes or PYQ) */}
            {isSubjectVisible && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 rounded-xl border border-gray-200 bg-gray-50/70">
                {/* Creatable Searchable Combobox for Subject */}
                <div ref={comboboxRef} className="relative">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                    Subject Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="res-subject"
                      name="subjectName"
                      type="text"
                      placeholder="Type or select a subject (e.g. Computer Networks)"
                      value={subjectInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubjectInput(val);
                        setSubjectName(val);
                        setIsSubjectDropdownOpen(true);
                      }}
                      onFocus={() => setIsSubjectDropdownOpen(true)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 pr-9 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                      disabled={isPending || !isFormUnlocked}
                    />
                    {subjectName && (
                      <button
                        type="button"
                        onClick={() => {
                          setSubjectName("");
                          setSubjectInput("");
                          setIsSubjectDropdownOpen(true);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 font-bold text-sm"
                        title="Clear subject"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  {/* Dropdown suggestions */}
                  {isSubjectDropdownOpen && isFormUnlocked && (
                    <div className="absolute z-30 mt-1 w-full max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg py-1 text-sm">
                      {subjectInput.trim() && !exactMatchExists && (
                        <button
                          type="button"
                          onClick={() => handleCreateSubject(subjectInput)}
                          className="w-full text-left px-3.5 py-2 font-medium text-indigo-600 hover:bg-indigo-50 flex items-center gap-2 border-b border-gray-100"
                        >
                          <span>✨</span>
                          <span>Create new subject: &quot;{subjectInput.trim()}&quot;</span>
                        </button>
                      )}

                      {filteredSubjects.length > 0 ? (
                        filteredSubjects.map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => handleSelectSubject(sub)}
                            className={`w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-gray-100 flex items-center justify-between ${
                              subjectName === sub ? "bg-indigo-50/60 text-indigo-700 font-bold" : "text-gray-700"
                            }`}
                          >
                            <span>📖 {sub}</span>
                            {subjectName === sub && <span className="text-indigo-600">✓</span>}
                          </button>
                        ))
                      ) : (
                        !subjectInput.trim() && (
                          <div className="px-3.5 py-3 text-xs text-gray-400 text-center">
                            No subjects created yet. Type above to create one.
                          </div>
                        )
                      )}
                    </div>
                  )}
                  <p className="mt-1 text-[11px] text-gray-500">
                    Students will browse folder hierarchies categorized by this subject name.
                  </p>
                </div>

                {/* Dynamic Exam Term Field (Strictly for PYQ) */}
                {isExamTermVisible && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                      Exam Term <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label
                        className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-bold cursor-pointer transition ${
                          examTerm === "Mid"
                            ? "bg-indigo-50 border-indigo-600 text-indigo-700 shadow-sm ring-1 ring-indigo-600"
                            : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        <input
                          type="radio"
                          name="examTerm"
                          value="Mid"
                          checked={examTerm === "Mid"}
                          onChange={() => setExamTerm("Mid")}
                          className="sr-only"
                          disabled={isPending || !isFormUnlocked}
                        />
                        <span>📝 Mid-Term Exam</span>
                      </label>

                      <label
                        className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-bold cursor-pointer transition ${
                          examTerm === "End"
                            ? "bg-emerald-50 border-emerald-600 text-emerald-800 shadow-sm ring-1 ring-emerald-600"
                            : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        <input
                          type="radio"
                          name="examTerm"
                          value="End"
                          checked={examTerm === "End"}
                          onChange={() => setExamTerm("End")}
                          className="sr-only"
                          disabled={isPending || !isFormUnlocked}
                        />
                        <span>🎓 End-Term Exam</span>
                      </label>
                    </div>
                    <p className="mt-1 text-[11px] text-gray-500">
                      Sorts into the student&apos;s &quot;Mid&quot; or &quot;End&quot; semester examination folders.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Title */}
            <div>
              <label htmlFor="res-title" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Resource Document Title <span className="text-red-500">*</span>
              </label>
              <input
                id="res-title"
                type="text"
                required
                placeholder="e.g. Midterm 2024 Question Paper with Solution Key"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isPending || !isFormUnlocked}
              />
            </div>

            {/* File Source Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Document Link */}
              <div>
                <label htmlFor="res-url" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                  Document / File Link (Cloudinary, Drive, PDF) {!selectedFile && <span className="text-red-500">*</span>}
                </label>
                <input
                  id="res-url"
                  type="text"
                  required={!selectedFile}
                  placeholder={selectedFile ? "Using attached file below..." : "https://res.cloudinary.com/... or Drive URL"}
                  value={fileUrl}
                  onChange={(e) => {
                    setFileUrl(e.target.value);
                    if (e.target.value.trim()) setSelectedFile(null);
                  }}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 disabled:bg-gray-100"
                  disabled={isPending || !isFormUnlocked}
                />
              </div>

              {/* Local File Attachment */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                  Or Attach Local PDF / Document (Cloudinary)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,image/*"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer disabled:opacity-50"
                  disabled={isPending || !isFormUnlocked}
                />
                {selectedFile && (
                  <div className="mt-2 flex items-center justify-between px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-100 text-xs text-indigo-700">
                    <span className="truncate font-medium">
                      📄 {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="text-indigo-400 hover:text-red-600 font-bold ml-2 text-sm"
                      title="Remove attachment"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Cascading Target Scope Selector */}
            <div className="pt-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1.5">
                Target Audience Cohort Scope
              </label>
              <CascadingScopeSelector
                departments={departments}
                value={scopeValues}
                onChange={setScopeValues}
                disabled={isPending || !isFormUnlocked}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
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
              disabled={isPending || !isFormUnlocked}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {isPending ? (
                <span>Saving...</span>
              ) : editingId ? (
                <span>Update Resource</span>
              ) : (
                <span>Upload & Publish Resource</span>
              )}
            </button>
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
                  <th className="px-6 py-3 font-semibold">Title & Hierarchy</th>
                  <th className="px-6 py-3 font-semibold">Type</th>
                  <th className="px-6 py-3 font-semibold">Subject / Term</th>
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
                        href={item.fileUrl.includes("res.cloudinary.com") ? `/api/resources/${item.id}/view` : item.fileUrl}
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
                      {item.subjectName ? (
                        <div className="flex flex-col gap-1 items-start">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                            📖 {item.subjectName}
                          </span>
                          {item.examTerm && (
                            <span
                              className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                item.examTerm === "Mid"
                                  ? "bg-indigo-100 text-indigo-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {item.examTerm}-Term Exam
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 italic">—</span>
                      )}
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
            No academic resources uploaded yet. Select a Resource Type above to post syllabus, notes, or past papers.
          </div>
        )}
      </div>
    </div>
  );
}
