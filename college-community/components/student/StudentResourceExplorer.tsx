"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { StudentResourceItem } from "@/app/actions/student-resources";
import { ResourceType, ExamTerm } from "@/models/Resource";

interface StudentHierarchy {
  departmentName: string;
  courseName: string;
  semesterName: string;
  sectionName?: string;
}

interface StudentResourceExplorerProps {
  resources: StudentResourceItem[];
  studentHierarchy: StudentHierarchy;
  initialType?: string;
  initialSubject?: string;
  initialTerm?: string;
}

const CATEGORIES = [
  { label: "All Files", value: "All", icon: "📑" },
  { label: "Syllabus", value: "Syllabus", icon: "📘" },
  { label: "Academic Calendar", value: "Academic Calendar", icon: "📅" },
  { label: "Notes & Material", value: "Notes", icon: "📚" },
  { label: "PYQs (Past Papers)", value: "PYQ", icon: "📝" },
];

export default function StudentResourceExplorer({
  resources,
  studentHierarchy,
  initialType = "All",
  initialSubject = "",
  initialTerm = "",
}: StudentResourceExplorerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Navigation state
  const [selectedType, setSelectedType] = useState<string>(
    searchParams.get("type") || initialType || "All"
  );
  const [selectedSubject, setSelectedSubject] = useState<string>(
    searchParams.get("subject") || initialSubject || ""
  );
  const [selectedTerm, setSelectedTerm] = useState<string>(
    searchParams.get("term") || initialTerm || ""
  );
  const [subjectSearchQuery, setSubjectSearchQuery] = useState("");

  // Sync state when URL params change
  useEffect(() => {
    const typeParam = searchParams.get("type") || "All";
    const subParam = searchParams.get("subject") || "";
    const termParam = searchParams.get("term") || "";

    setSelectedType(typeParam);
    setSelectedSubject(subParam);
    setSelectedTerm(termParam);
  }, [searchParams]);

  // Update URL helper
  const navigateTo = (type: string, subject = "", term = "") => {
    setSelectedType(type);
    setSelectedSubject(subject);
    setSelectedTerm(term);

    const params = new URLSearchParams();
    if (type && type !== "All") params.set("type", type);
    if (subject) params.set("subject", subject);
    if (term) params.set("term", term);

    const qs = params.toString();
    router.push(qs ? `/dashboard/resources?${qs}` : "/dashboard/resources", {
      scroll: false,
    });
  };

  // ── Derived Data: Grouped by Subjects for Notes & PYQs ──

  // Notes grouped by subject
  const notesSubjects = useMemo(() => {
    const notesDocs = resources.filter((r) => r.resourceType === "Notes");
    const map = new Map<string, StudentResourceItem[]>();

    notesDocs.forEach((doc) => {
      const subject = (doc.subjectName || "").trim();
      if (!subject) return; // Skip documents without subject so no false "General" folder is created
      const list = map.get(subject) || [];
      list.push(doc);
      map.set(subject, list);
    });

    return Array.from(map.entries())
      .map(([name, docs]) => ({
        name,
        count: docs.length,
        docs,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [resources]);

  // PYQs grouped by subject
  const pyqSubjects = useMemo(() => {
    const pyqDocs = resources.filter((r) => r.resourceType === "PYQ");
    const map = new Map<string, StudentResourceItem[]>();

    pyqDocs.forEach((doc) => {
      const subject = (doc.subjectName || "").trim();
      if (!subject) return; // Skip documents without subject so no false "General" folder is created
      const list = map.get(subject) || [];
      list.push(doc);
      map.set(subject, list);
    });

    return Array.from(map.entries())
      .map(([name, docs]) => {
        const midCount = docs.filter((d) => d.examTerm?.toLowerCase() === "mid").length;
        const endCount = docs.filter((d) => d.examTerm?.toLowerCase() === "end").length;
        return {
          name,
          count: docs.length,
          midCount,
          endCount,
          docs,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [resources]);

  // Current documents to show (for Flat list or drilled-down folders)
  const currentDocuments = useMemo(() => {
    if (selectedType === "Notes") {
      if (!selectedSubject) return [];
      const group = notesSubjects.find(
        (s) => s.name.toLowerCase() === selectedSubject.toLowerCase()
      );
      return group ? group.docs : [];
    }

    if (selectedType === "PYQ") {
      if (!selectedSubject) return [];
      const group = pyqSubjects.find(
        (s) => s.name.toLowerCase() === selectedSubject.toLowerCase()
      );
      if (!group) return [];
      if (!selectedTerm) {
        return group.docs;
      }
      return group.docs.filter(
        (d) => d.examTerm?.toLowerCase() === selectedTerm.toLowerCase()
      );
    }

    // Flat list for "All", "Syllabus", "Academic Calendar"
    if (selectedType === "All") {
      return resources;
    }
    return resources.filter((r) => r.resourceType === selectedType);
  }, [selectedType, selectedSubject, selectedTerm, resources, notesSubjects, pyqSubjects]);

  // Filtered subject lists for Search
  const filteredNotesSubjects = useMemo(() => {
    const q = subjectSearchQuery.trim().toLowerCase();
    if (!q) return notesSubjects;
    return notesSubjects.filter((s) => s.name.toLowerCase().includes(q));
  }, [notesSubjects, subjectSearchQuery]);

  const filteredPyqSubjects = useMemo(() => {
    const q = subjectSearchQuery.trim().toLowerCase();
    if (!q) return pyqSubjects;
    return pyqSubjects.filter((s) => s.name.toLowerCase().includes(q));
  }, [pyqSubjects, subjectSearchQuery]);

  const getTypeBadge = (type: ResourceType) => {
    switch (type) {
      case "Syllabus":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Syllabus
          </span>
        );
      case "Academic Calendar":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            Calendar
          </span>
        );
      case "Notes":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Lecture Notes
          </span>
        );
      case "PYQ":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            PYQ
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Top Header / Banner ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 mb-2">
              <span>📁</span> Academic Repository
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Course Materials &amp; Study Hub
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-500">
              Mapped to{" "}
              <span className="font-semibold text-gray-800">
                {studentHierarchy.departmentName} &rsaquo; {studentHierarchy.courseName} &rsaquo; {studentHierarchy.semesterName}
              </span>
              {studentHierarchy.sectionName && (
                <span> &rsaquo; {studentHierarchy.sectionName}</span>
              )}
            </p>
          </div>
          <div className="text-right self-start sm:self-auto">
            <span className="text-sm font-bold text-gray-900">{resources.length}</span>
            <span className="text-xs text-gray-500 ml-1">Total Documents</span>
          </div>
        </div>

        {/* Category Pills Navigation */}
        <div className="flex items-center gap-2 overflow-x-auto pt-6 border-t border-gray-100 mt-6 no-scrollbar">
          {CATEGORIES.map((cat) => {
            const isActive = selectedType.toLowerCase() === cat.value.toLowerCase();
            return (
              <button
                key={cat.value}
                onClick={() => navigateTo(cat.value)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isActive
                    ? "bg-[#c01026] text-white shadow-sm shadow-red-900/20"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200/80 hover:text-gray-900"
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Breadcrumb Trail Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center flex-wrap gap-2 px-4 py-3 rounded-xl bg-gray-50 border border-gray-200/80 text-xs text-gray-600 shadow-sm"
      >
        {/* Cohort Root */}
        <button
          onClick={() => navigateTo("All")}
          className="font-medium text-gray-500 hover:text-indigo-600 transition flex items-center gap-1"
        >
          <span>🏛️</span>
          <span>{studentHierarchy.departmentName}</span>
        </button>
        <span className="text-gray-400">/</span>

        <span className="font-medium text-gray-500">{studentHierarchy.courseName}</span>
        <span className="text-gray-400">/</span>

        <span className="font-medium text-gray-500">{studentHierarchy.semesterName}</span>
        <span className="text-gray-400">/</span>

        {/* Selected Type */}
        <button
          onClick={() => navigateTo(selectedType)}
          className={`font-semibold hover:underline transition ${
            !selectedSubject ? "text-indigo-600 font-bold" : "text-gray-700"
          }`}
        >
          {selectedType === "All"
            ? "All Documents"
            : selectedType === "PYQ"
            ? "PYQ Question Papers"
            : selectedType === "Notes"
            ? "Lecture Notes"
            : selectedType}
        </button>

        {/* Selected Subject */}
        {selectedSubject && (
          <>
            <span className="text-gray-400">/</span>
            <button
              onClick={() => navigateTo(selectedType, selectedSubject)}
              className={`font-semibold hover:underline transition ${
                !selectedTerm ? "text-indigo-600 font-bold" : "text-gray-700"
              }`}
            >
              📖 {selectedSubject}
            </button>
          </>
        )}

        {/* Selected Term (for PYQ) */}
        {selectedTerm && (
          <>
            <span className="text-gray-400">/</span>
            <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
              {selectedTerm === "Mid" ? "Mid-Term Exam" : "End-Term Exam"}
            </span>
          </>
        )}
      </nav>

      {/* ── MAIN CONTENT AREA ── */}

      {/* ── CASE 1: NOTES (Folder Drill-Down) ── */}
      {selectedType === "Notes" && !selectedSubject && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span>📚</span>
                <span>Select a Subject Folder</span>
              </h2>
              <p className="text-xs text-gray-500">
                Study notes and faculty materials categorized by subject for your cohort.
              </p>
            </div>

            {notesSubjects.length > 3 && (
              <div className="w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Filter subjects..."
                  value={subjectSearchQuery}
                  onChange={(e) => setSubjectSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                />
              </div>
            )}
          </div>

          {filteredNotesSubjects.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNotesSubjects.map((sub) => (
                <button
                  key={sub.name}
                  onClick={() => navigateTo("Notes", sub.name)}
                  className="group flex flex-col justify-between p-5 rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md hover:border-indigo-300 transition-all text-left"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <svg
                        className="w-6 h-6"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M19.5 21a3 3 0 0 0 3-3v-4.5a3 3 0 0 0-3-3h-1.5V6a3 3 0 0 0-3-3h-9A3 3 0 0 0 3 6v12a3 3 0 0 0 3 3h13.5ZM6 4.5h9A1.5 1.5 0 0 1 16.5 6v4.5H6V4.5Zm0 7.5h10.5v6H6v-6Z" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-gray-900 text-sm sm:text-base group-hover:text-indigo-600 transition truncate">
                        {sub.name}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {sub.count} {sub.count === 1 ? "document" : "documents"} available
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-indigo-600 group-hover:text-indigo-700">
                    <span>Open Subject Folder</span>
                    <span>&rarr;</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center shadow-sm">
              <span className="text-3xl">📁</span>
              <h3 className="mt-2 font-bold text-gray-900 text-sm">No Subjects Found</h3>
              <p className="mt-1 text-xs text-gray-500">
                No lecture notes have been published for this semester yet.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── CASE 2: PYQ (Subject Folder Level) ── */}
      {selectedType === "PYQ" && !selectedSubject && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span>📝</span>
                <span>Past Year Question Papers — Select Subject</span>
              </h2>
              <p className="text-xs text-gray-500">
                Browse examination archives broken down by Mid-Term and End-Term papers.
              </p>
            </div>

            {pyqSubjects.length > 3 && (
              <div className="w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Filter PYQ subjects..."
                  value={subjectSearchQuery}
                  onChange={(e) => setSubjectSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                />
              </div>
            )}
          </div>

          {filteredPyqSubjects.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPyqSubjects.map((sub) => (
                <button
                  key={sub.name}
                  onClick={() => navigateTo("PYQ", sub.name)}
                  className="group flex flex-col justify-between p-5 rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md hover:border-emerald-300 transition-all text-left"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.8}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                        />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-gray-900 text-sm sm:text-base group-hover:text-emerald-700 transition truncate">
                        {sub.name}
                      </h3>
                      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                          Mid: {sub.midCount}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100">
                          End: {sub.endCount}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-emerald-700 group-hover:text-emerald-800">
                    <span>Explore Exam Terms</span>
                    <span>&rarr;</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center shadow-sm">
              <span className="text-3xl">📝</span>
              <h3 className="mt-2 font-bold text-gray-900 text-sm">No PYQ Papers Found</h3>
              <p className="mt-1 text-xs text-gray-500">
                Exam archives will be published by faculty prior to semester exams.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── CASE 3: PYQ (Sub-folder: Term Selection: Mid vs End) ── */}
      {selectedType === "PYQ" && selectedSubject && !selectedTerm && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span>📖</span>
                <span>{selectedSubject}</span>
              </h2>
              <p className="text-xs text-gray-500">
                Select an examination period to view question papers and solutions.
              </p>
            </div>
            <button
              onClick={() => navigateTo("PYQ")}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
            >
              <span>&larr;</span>
              <span>Back to all subjects</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Mid-Term Subfolder */}
            <button
              onClick={() => navigateTo("PYQ", selectedSubject, "Mid")}
              className="group p-6 rounded-2xl border border-indigo-100 bg-white hover:bg-indigo-50/30 hover:border-indigo-300 shadow-sm hover:shadow-md transition text-left flex items-start gap-4"
            >
              <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <span className="text-2xl">📝</span>
              </div>
              <div className="flex-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                  Mid-Semester
                </span>
                <h3 className="text-base font-bold text-gray-900 mt-1 group-hover:text-indigo-600 transition">
                  Mid-Term Exams (Mid)
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Question papers, unit tests, and answer keys from previous midterms.
                </p>
                <div className="mt-4 flex items-center justify-between text-xs font-bold text-indigo-600">
                  <span>
                    {currentDocuments.filter((d) => d.examTerm === "Mid").length} Papers Available
                  </span>
                  <span>View Documents &rarr;</span>
                </div>
              </div>
            </button>

            {/* End-Term Subfolder */}
            <button
              onClick={() => navigateTo("PYQ", selectedSubject, "End")}
              className="group p-6 rounded-2xl border border-emerald-100 bg-white hover:bg-emerald-50/30 hover:border-emerald-300 shadow-sm hover:shadow-md transition text-left flex items-start gap-4"
            >
              <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <span className="text-2xl">🎓</span>
              </div>
              <div className="flex-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  End-Semester
                </span>
                <h3 className="text-base font-bold text-gray-900 mt-1 group-hover:text-emerald-700 transition">
                  End-Term Exams (End)
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Final university question papers, semester tests, and model solutions.
                </p>
                <div className="mt-4 flex items-center justify-between text-xs font-bold text-emerald-700">
                  <span>
                    {currentDocuments.filter((d) => d.examTerm === "End").length} Papers Available
                  </span>
                  <span>View Documents &rarr;</span>
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ── CASE 4: DOCUMENT GRID (When inside a specific Subject/Term, or Flat view) ── */}
      {((selectedType !== "Notes" && selectedType !== "PYQ") ||
        (selectedType === "Notes" && selectedSubject) ||
        (selectedType === "PYQ" && selectedSubject && selectedTerm)) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-800">
              {selectedType === "Notes"
                ? `Documents in "${selectedSubject}" (${currentDocuments.length})`
                : selectedType === "PYQ"
                ? `${selectedTerm}-Term Papers for "${selectedSubject}" (${currentDocuments.length})`
                : `${selectedType} Documents (${currentDocuments.length})`}
            </h2>

            {/* Quick Back buttons */}
            {selectedType === "Notes" && selectedSubject && (
              <button
                onClick={() => navigateTo("Notes")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                &larr; Back to Subjects
              </button>
            )}
            {selectedType === "PYQ" && selectedSubject && selectedTerm && (
              <button
                onClick={() => navigateTo("PYQ", selectedSubject)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                &larr; Back to Term Options
              </button>
            )}
          </div>

          {currentDocuments.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {currentDocuments.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-1.5">
                        {getTypeBadge(item.resourceType)}
                        {item.examTerm && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.examTerm === "Mid"
                                ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                : "bg-emerald-50 text-emerald-800 border border-emerald-100"
                            }`}
                          >
                            {item.examTerm}-Term
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-gray-400">
                        {new Date(item.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>

                    <h3 className="font-bold text-gray-900 text-sm sm:text-base group-hover:text-indigo-600 transition line-clamp-2">
                      {item.title}
                    </h3>

                    <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                      {item.subjectName && (
                        <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                          📖 {item.subjectName}
                        </span>
                      )}
                      <span className="text-[11px] font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                        Audience: {item.targetCohort}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                    <a
                      href={
                        item.fileUrl.includes("res.cloudinary.com")
                          ? `/api/resources/${item.id}/view`
                          : item.fileUrl
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                        />
                      </svg>
                      <span>Open File</span>
                    </a>

                    <a
                      href={
                        item.fileUrl.includes("res.cloudinary.com")
                          ? `/api/resources/${item.id}/view?download=true`
                          : item.fileUrl
                      }
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-medium transition"
                      title="Direct Download"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                        />
                      </svg>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-sm max-w-lg mx-auto">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                  />
                </svg>
              </div>
              <h3 className="font-bold text-gray-900 text-base">No Documents Found</h3>
              <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                {selectedType === "PYQ"
                  ? `No ${selectedTerm}-Term question papers uploaded yet for ${selectedSubject}.`
                  : selectedType === "Notes"
                  ? `No study notes uploaded yet for ${selectedSubject}.`
                  : `No documents uploaded yet matching ${selectedType}.`}
              </p>
              <div className="mt-5">
                <button
                  onClick={() => navigateTo(selectedType)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                >
                  <span>&larr; Return to {selectedType} folder</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
