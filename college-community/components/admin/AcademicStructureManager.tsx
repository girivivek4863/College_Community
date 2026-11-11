"use client";

import { useState, useTransition } from "react";
import {
  AcademicTreeDepartment,
  AcademicTreeCourse,
  AcademicTreeSemester,
  AcademicTreeSection,
} from "@/types/academic";
import {
  addDepartment,
  editDepartment,
  deleteDepartment,
  addCourse,
  editCourse,
  deleteCourse,
  addSemester,
  editSemester,
  deleteSemester,
  addSection,
  editSection,
  deleteSection,
  getAcademicStructureTree,
} from "@/app/actions/academic-structure";

interface AcademicStructureManagerProps {
  initialTree: AcademicTreeDepartment[];
}

export default function AcademicStructureManager({ initialTree }: AcademicStructureManagerProps) {
  const [tree, setTree] = useState<AcademicTreeDepartment[]>(initialTree);
  const [isPending, startTransition] = useTransition();

  // Selection State
  const [selectedDeptId, setSelectedDeptId] = useState<string>("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>("");

  // Input states for Add
  const [newDeptName, setNewDeptName] = useState("");
  const [showAddDept, setShowAddDept] = useState(false);

  const [newCourseName, setNewCourseName] = useState("");
  const [showAddCourse, setShowAddCourse] = useState(false);

  const [newSemName, setNewSemName] = useState("");
  const [showAddSem, setShowAddSem] = useState(false);

  const [newSecName, setNewSecName] = useState("");
  const [showAddSec, setShowAddSec] = useState(false);

  // Input states for Inline Edit
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [editDeptName, setEditDeptName] = useState("");

  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editCourseName, setEditCourseName] = useState("");

  const [editingSemId, setEditingSemId] = useState<string | null>(null);
  const [editSemName, setEditSemName] = useState("");

  const [editingSecId, setEditingSecId] = useState<string | null>(null);
  const [editSecName, setEditSecName] = useState("");

  // Alerts
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Helper to re-fetch live tree
  const refreshTree = async () => {
    try {
      const refreshed = await getAcademicStructureTree();
      setTree(refreshed);
    } catch (err) {
      console.error("Failed to refresh academic tree:", err);
    }
  };

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4500);
  };

  // Resolve currently selected objects from tree
  const activeDept = tree.find((d) => d.id === selectedDeptId);
  const activeCourse = activeDept?.courses.find((c) => c.id === selectedCourseId);
  const activeSemester = activeCourse?.semesters.find((s) => s.id === selectedSemesterId);

  // Total counts across the tree
  const totalDepts = tree.length;
  const totalCourses = tree.reduce((acc, d) => acc + d.courses.length, 0);
  const totalSemesters = tree.reduce(
    (acc, d) => acc + d.courses.reduce((cAcc, c) => cAcc + c.semesters.length, 0),
    0
  );
  const totalSections = tree.reduce(
    (acc, d) =>
      acc +
      d.courses.reduce(
        (cAcc, c) => cAcc + c.semesters.reduce((sAcc, s) => sAcc + s.sections.length, 0),
        0
      ),
    0
  );

  // ─── Level 1 Handlers: Department ───────────────────────────────────────────

  const handleAddDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;

    startTransition(async () => {
      const res = await addDepartment(newDeptName.trim());
      if (res.success) {
        showFeedback("success", res.message);
        setNewDeptName("");
        setShowAddDept(false);
        await refreshTree();
        if (res.id) setSelectedDeptId(res.id);
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  const handleEditDepartment = (dept: AcademicTreeDepartment) => {
    if (!editDeptName.trim()) return;

    startTransition(async () => {
      const res = await editDepartment(dept.id, editDeptName.trim());
      if (res.success) {
        showFeedback("success", res.message);
        setEditingDeptId(null);
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  const handleDeleteDepartment = (dept: AcademicTreeDepartment) => {
    const confirmed = window.confirm(
      `⚠️ WARNING: Deleting department "${dept.name}" will permanently delete ALL ${dept.courses.length} courses, their semesters, and all sections within them!\n\nAre you sure you want to proceed?`
    );
    if (!confirmed) return;

    startTransition(async () => {
      const res = await deleteDepartment(dept.id);
      if (res.success) {
        showFeedback("success", res.message);
        if (selectedDeptId === dept.id) {
          setSelectedDeptId("");
          setSelectedCourseId("");
          setSelectedSemesterId("");
        }
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  // ─── Level 2 Handlers: Course ───────────────────────────────────────────────

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeptId || !newCourseName.trim()) return;

    startTransition(async () => {
      const res = await addCourse(selectedDeptId, newCourseName.trim());
      if (res.success) {
        showFeedback("success", res.message);
        setNewCourseName("");
        setShowAddCourse(false);
        await refreshTree();
        if (res.id) setSelectedCourseId(res.id);
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  const handleEditCourse = (course: AcademicTreeCourse) => {
    if (!editCourseName.trim()) return;

    startTransition(async () => {
      const res = await editCourse(course.id, editCourseName.trim());
      if (res.success) {
        showFeedback("success", res.message);
        setEditingCourseId(null);
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  const handleDeleteCourse = (course: AcademicTreeCourse) => {
    const confirmed = window.confirm(
      `⚠️ WARNING: Deleting course "${course.name}" will permanently delete ALL ${course.semesters.length} semesters and all sections within it!\n\nAre you sure?`
    );
    if (!confirmed) return;

    startTransition(async () => {
      const res = await deleteCourse(course.id);
      if (res.success) {
        showFeedback("success", res.message);
        if (selectedCourseId === course.id) {
          setSelectedCourseId("");
          setSelectedSemesterId("");
        }
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  // ─── Level 3 Handlers: Semester ─────────────────────────────────────────────

  const handleAddSemester = (nameToAdd?: string) => {
    const semName = (nameToAdd || newSemName).trim();
    if (!selectedCourseId || !semName) return;

    startTransition(async () => {
      const res = await addSemester(selectedCourseId, semName);
      if (res.success) {
        showFeedback("success", res.message);
        setNewSemName("");
        setShowAddSem(false);
        await refreshTree();
        if (res.id) setSelectedSemesterId(res.id);
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  const handleEditSemester = (semester: AcademicTreeSemester) => {
    if (!editSemName.trim()) return;

    startTransition(async () => {
      const res = await editSemester(semester.id, editSemName.trim());
      if (res.success) {
        showFeedback("success", res.message);
        setEditingSemId(null);
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  const handleDeleteSemester = (semester: AcademicTreeSemester) => {
    const confirmed = window.confirm(
      `⚠️ WARNING: Deleting "${semester.name}" will permanently delete ALL ${semester.sections.length} sections in this semester!\n\nAre you sure?`
    );
    if (!confirmed) return;

    startTransition(async () => {
      const res = await deleteSemester(semester.id);
      if (res.success) {
        showFeedback("success", res.message);
        if (selectedSemesterId === semester.id) {
          setSelectedSemesterId("");
        }
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  // ─── Level 4 Handlers: Section ──────────────────────────────────────────────

  const handleAddSection = (nameToAdd?: string) => {
    const secName = (nameToAdd || newSecName).trim().toUpperCase();
    if (!selectedSemesterId || !secName) return;

    startTransition(async () => {
      const res = await addSection(selectedSemesterId, secName);
      if (res.success) {
        showFeedback("success", res.message);
        setNewSecName("");
        setShowAddSec(false);
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  const handleEditSection = (section: AcademicTreeSection) => {
    if (!editSecName.trim()) return;

    startTransition(async () => {
      const res = await editSection(section.id, editSecName.trim().toUpperCase());
      if (res.success) {
        showFeedback("success", res.message);
        setEditingSecId(null);
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  const handleDeleteSection = (section: AcademicTreeSection) => {
    const confirmed = window.confirm(`Delete Section "${section.name}"?`);
    if (!confirmed) return;

    startTransition(async () => {
      const res = await deleteSection(section.id);
      if (res.success) {
        showFeedback("success", res.message);
        await refreshTree();
      } else {
        showFeedback("error", res.message);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* ── Page Header & Stats Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Academic Structure Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your college hierarchy: Departments → Courses (Branches) → Semesters → Sections
          </p>
        </div>

        {/* Global Stats Pill Counter */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
            <span className="h-2 w-2 rounded-full bg-indigo-600" />
            {totalDepts} {totalDepts === 1 ? "Dept" : "Depts"}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            {totalCourses} {totalCourses === 1 ? "Course" : "Courses"}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-100">
            <span className="h-2 w-2 rounded-full bg-violet-600" />
            {totalSemesters} {totalSemesters === 1 ? "Sem" : "Sems"}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            {totalSections} {totalSections === 1 ? "Sec" : "Secs"}
          </span>
        </div>
      </div>

      {/* ── Status Feedback Banner ── */}
      {feedback && (
        <div
          role="alert"
          className={`p-3.5 rounded-xl text-sm font-medium flex items-center justify-between border ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <svg className="w-5 h-5 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-red-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs underline hover:opacity-75"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── Interactive Breadcrumbs Bar ── */}
      <div className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-600 flex items-center gap-2 overflow-x-auto shadow-xs">
        <button
          onClick={() => {
            setSelectedDeptId("");
            setSelectedCourseId("");
            setSelectedSemesterId("");
          }}
          className={`font-semibold hover:text-indigo-600 transition ${
            !selectedDeptId ? "text-indigo-600 font-bold" : "text-gray-500"
          }`}
        >
          🏛️ All Departments
        </button>

        {activeDept && (
          <>
            <span className="text-gray-300">/</span>
            <button
              onClick={() => {
                setSelectedCourseId("");
                setSelectedSemesterId("");
              }}
              className={`font-semibold hover:text-indigo-600 transition truncate max-w-xs ${
                !selectedCourseId ? "text-indigo-600 font-bold" : "text-gray-500"
              }`}
            >
              {activeDept.name}
            </button>
          </>
        )}

        {activeCourse && (
          <>
            <span className="text-gray-300">/</span>
            <button
              onClick={() => {
                setSelectedSemesterId("");
              }}
              className={`font-semibold hover:text-indigo-600 transition truncate max-w-xs ${
                !selectedSemesterId ? "text-indigo-600 font-bold" : "text-gray-500"
              }`}
            >
              {activeCourse.name}
            </button>
          </>
        )}

        {activeSemester && (
          <>
            <span className="text-gray-300">/</span>
            <span className="text-indigo-600 font-bold truncate max-w-xs">
              {activeSemester.name}
            </span>
          </>
        )}
      </div>

      {/* ── 4-Level Cascading Management Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {/* ════════════════════════════════════════════════════════════════════
            LEVEL 1: DEPARTMENTS
           ════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden flex flex-col min-h-[460px]">
          {/* Header */}
          <div className="p-3.5 border-b border-gray-100 bg-indigo-50/50 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                <span>1. Departments</span>
                <span className="text-[10px] font-semibold bg-indigo-100 text-indigo-700 px-1.5 py-0.2 rounded-full">
                  {tree.length}
                </span>
              </h3>
            </div>
            <button
              onClick={() => setShowAddDept(!showAddDept)}
              className="px-2 py-1 rounded-md bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1 shadow-xs"
            >
              <span>+ Add</span>
            </button>
          </div>

          {/* Add Department Form */}
          {showAddDept && (
            <form onSubmit={handleAddDepartment} className="p-3 border-b border-gray-200 bg-gray-50 space-y-2">
              <input
                type="text"
                autoFocus
                placeholder="Department Name (e.g. Engineering)"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-gray-300 focus:outline-none focus:border-indigo-600 bg-white"
                disabled={isPending}
              />
              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddDept(false)}
                  className="px-2.5 py-1 text-xs text-gray-500 hover:text-gray-700 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newDeptName.trim() || isPending}
                  className="px-3 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          {/* List */}
          <div className="flex-1 p-2 space-y-1 overflow-y-auto max-h-[500px]">
            {tree.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-400 italic">
                No departments created yet. Click "+ Add" to create one.
              </div>
            ) : (
              tree.map((dept) => {
                const isSelected = dept.id === selectedDeptId;
                const isEditing = editingDeptId === dept.id;

                if (isEditing) {
                  return (
                    <div key={dept.id} className="p-2 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
                      <input
                        type="text"
                        value={editDeptName}
                        onChange={(e) => setEditDeptName(e.target.value)}
                        className="w-full text-xs px-2 py-1 rounded border border-gray-300 focus:outline-none focus:border-indigo-600 bg-white"
                        autoFocus
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => setEditingDeptId(null)}
                          className="px-2 py-0.5 text-xs text-gray-500 hover:text-gray-700"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleEditDepartment(dept)}
                          className="px-2.5 py-0.5 text-xs bg-indigo-600 text-white rounded font-medium"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={dept.id}
                    onClick={() => {
                      setSelectedDeptId(dept.id);
                      setSelectedCourseId("");
                      setSelectedSemesterId("");
                    }}
                    className={`group w-full text-left p-2.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow-xs font-semibold"
                        : "text-gray-700 hover:bg-gray-100/80"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{dept.name}</p>
                      <p
                        className={`text-[10px] ${
                          isSelected ? "text-indigo-200" : "text-gray-400"
                        }`}
                      >
                        {dept.courses.length} {dept.courses.length === 1 ? "course" : "courses"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                      <button
                        title="Edit name"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingDeptId(dept.id);
                          setEditDeptName(dept.name);
                        }}
                        className={`p-1 rounded hover:bg-black/10 ${
                          isSelected ? "text-white" : "text-gray-500 hover:text-indigo-600"
                        }`}
                      >
                        ✎
                      </button>
                      <button
                        title="Delete (Cascading)"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDepartment(dept);
                        }}
                        className={`p-1 rounded hover:bg-red-500 hover:text-white ${
                          isSelected ? "text-white" : "text-gray-400 hover:text-red-600"
                        }`}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            LEVEL 2: COURSES / BRANCHES
           ════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden flex flex-col min-h-[460px]">
          {/* Header */}
          <div className="p-3.5 border-b border-gray-100 bg-blue-50/50 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                <span>2. Courses (Branches)</span>
                {activeDept && (
                  <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded-full">
                    {activeDept.courses.length}
                  </span>
                )}
              </h3>
            </div>
            {activeDept && (
              <button
                onClick={() => setShowAddCourse(!showAddCourse)}
                className="px-2 py-1 rounded-md bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition flex items-center gap-1 shadow-xs"
              >
                <span>+ Add</span>
              </button>
            )}
          </div>

          {/* Add Course Form */}
          {activeDept && showAddCourse && (
            <form onSubmit={handleAddCourse} className="p-3 border-b border-gray-200 bg-gray-50 space-y-2">
              <input
                type="text"
                autoFocus
                placeholder="Course / Branch Name (e.g. Computer Science)"
                value={newCourseName}
                onChange={(e) => setNewCourseName(e.target.value)}
                className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-gray-300 focus:outline-none focus:border-blue-600 bg-white"
                disabled={isPending}
              />
              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddCourse(false)}
                  className="px-2.5 py-1 text-xs text-gray-500 hover:text-gray-700 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newCourseName.trim() || isPending}
                  className="px-3 py-1 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          {/* List or Placeholder */}
          <div className="flex-1 p-2 space-y-1 overflow-y-auto max-h-[500px]">
            {!activeDept ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center text-gray-400">
                <span className="text-2xl mb-1">👈</span>
                <p className="text-xs font-medium">Select a Department</p>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Choose a department from column 1 to manage its branches.
                </p>
              </div>
            ) : activeDept.courses.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-400 italic">
                No courses yet in "{activeDept.name}". Click "+ Add" above.
              </div>
            ) : (
              activeDept.courses.map((course) => {
                const isSelected = course.id === selectedCourseId;
                const isEditing = editingCourseId === course.id;

                if (isEditing) {
                  return (
                    <div key={course.id} className="p-2 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
                      <input
                        type="text"
                        value={editCourseName}
                        onChange={(e) => setEditCourseName(e.target.value)}
                        className="w-full text-xs px-2 py-1 rounded border border-gray-300 focus:outline-none focus:border-blue-600 bg-white"
                        autoFocus
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => setEditingCourseId(null)}
                          className="px-2 py-0.5 text-xs text-gray-500 hover:text-gray-700"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleEditCourse(course)}
                          className="px-2.5 py-0.5 text-xs bg-blue-600 text-white rounded font-medium"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={course.id}
                    onClick={() => {
                      setSelectedCourseId(course.id);
                      setSelectedSemesterId("");
                    }}
                    className={`group w-full text-left p-2.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-xs font-semibold"
                        : "text-gray-700 hover:bg-gray-100/80"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{course.name}</p>
                      <p
                        className={`text-[10px] ${
                          isSelected ? "text-blue-200" : "text-gray-400"
                        }`}
                      >
                        {course.semesters.length} {course.semesters.length === 1 ? "semester" : "semesters"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                      <button
                        title="Edit name"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingCourseId(course.id);
                          setEditCourseName(course.name);
                        }}
                        className={`p-1 rounded hover:bg-black/10 ${
                          isSelected ? "text-white" : "text-gray-500 hover:text-blue-600"
                        }`}
                      >
                        ✎
                      </button>
                      <button
                        title="Delete (Cascading)"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCourse(course);
                        }}
                        className={`p-1 rounded hover:bg-red-500 hover:text-white ${
                          isSelected ? "text-white" : "text-gray-400 hover:text-red-600"
                        }`}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            LEVEL 3: SEMESTERS
           ════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden flex flex-col min-h-[460px]">
          {/* Header */}
          <div className="p-3.5 border-b border-gray-100 bg-violet-50/50 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-900 flex items-center gap-1.5">
                <span>3. Semesters</span>
                {activeCourse && (
                  <span className="text-[10px] font-semibold bg-violet-100 text-violet-700 px-1.5 py-0.2 rounded-full">
                    {activeCourse.semesters.length}
                  </span>
                )}
              </h3>
            </div>
            {activeCourse && (
              <button
                onClick={() => setShowAddSem(!showAddSem)}
                className="px-2 py-1 rounded-md bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 transition flex items-center gap-1 shadow-xs"
              >
                <span>+ Add</span>
              </button>
            )}
          </div>

          {/* Quick Semesters Bar */}
          {activeCourse && showAddSem && (
            <div className="p-3 border-b border-gray-200 bg-gray-50 space-y-2.5">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block w-full">
                  Quick Presets:
                </span>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleAddSemester(`Semester ${num}`)}
                    className="px-2 py-0.5 text-[10px] bg-white border border-gray-200 rounded text-gray-700 hover:bg-violet-50 hover:text-violet-700 font-medium"
                  >
                    Sem {num}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  placeholder="Custom (e.g. Semester 5)"
                  value={newSemName}
                  onChange={(e) => setNewSemName(e.target.value)}
                  className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-gray-300 focus:outline-none focus:border-violet-600 bg-white"
                  disabled={isPending}
                />
                <button
                  type="button"
                  onClick={() => handleAddSemester()}
                  disabled={!newSemName.trim() || isPending}
                  className="px-3 py-1.5 bg-violet-600 text-white text-xs font-semibold rounded-lg hover:bg-violet-700 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          {/* List or Placeholder */}
          <div className="flex-1 p-2 space-y-1 overflow-y-auto max-h-[500px]">
            {!activeCourse ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center text-gray-400">
                <span className="text-2xl mb-1">👈</span>
                <p className="text-xs font-medium">Select a Course</p>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Choose a course from column 2 to configure its semesters.
                </p>
              </div>
            ) : activeCourse.semesters.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-400 italic">
                No semesters yet in "{activeCourse.name}". Click "+ Add" above.
              </div>
            ) : (
              activeCourse.semesters.map((sem) => {
                const isSelected = sem.id === selectedSemesterId;
                const isEditing = editingSemId === sem.id;

                if (isEditing) {
                  return (
                    <div key={sem.id} className="p-2 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
                      <input
                        type="text"
                        value={editSemName}
                        onChange={(e) => setEditSemName(e.target.value)}
                        className="w-full text-xs px-2 py-1 rounded border border-gray-300 focus:outline-none focus:border-violet-600 bg-white"
                        autoFocus
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => setEditingSemId(null)}
                          className="px-2 py-0.5 text-xs text-gray-500 hover:text-gray-700"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleEditSemester(sem)}
                          className="px-2.5 py-0.5 text-xs bg-violet-600 text-white rounded font-medium"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={sem.id}
                    onClick={() => setSelectedSemesterId(sem.id)}
                    className={`group w-full text-left p-2.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? "bg-violet-600 text-white shadow-xs font-semibold"
                        : "text-gray-700 hover:bg-gray-100/80"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{sem.name}</p>
                      <p
                        className={`text-[10px] ${
                          isSelected ? "text-violet-200" : "text-gray-400"
                        }`}
                      >
                        {sem.sections.length} {sem.sections.length === 1 ? "section" : "sections"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                      <button
                        title="Edit name"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSemId(sem.id);
                          setEditSemName(sem.name);
                        }}
                        className={`p-1 rounded hover:bg-black/10 ${
                          isSelected ? "text-white" : "text-gray-500 hover:text-violet-600"
                        }`}
                      >
                        ✎
                      </button>
                      <button
                        title="Delete (Cascading)"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSemester(sem);
                        }}
                        className={`p-1 rounded hover:bg-red-500 hover:text-white ${
                          isSelected ? "text-white" : "text-gray-400 hover:text-red-600"
                        }`}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            LEVEL 4: SECTIONS
           ════════════════════════════════════════════════════════════════════ */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden flex flex-col min-h-[460px]">
          {/* Header */}
          <div className="p-3.5 border-b border-gray-100 bg-emerald-50/50 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                <span>4. Sections</span>
                {activeSemester && (
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-700 px-1.5 py-0.2 rounded-full">
                    {activeSemester.sections.length}
                  </span>
                )}
              </h3>
            </div>
            {activeSemester && (
              <button
                onClick={() => setShowAddSec(!showAddSec)}
                className="px-2 py-1 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition flex items-center gap-1 shadow-xs"
              >
                <span>+ Add</span>
              </button>
            )}
          </div>

          {/* Quick Sections Bar */}
          {activeSemester && showAddSec && (
            <div className="p-3 border-b border-gray-200 bg-gray-50 space-y-2.5">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block w-full">
                  Quick Presets:
                </span>
                {["A", "B", "C", "D"].map((secLetter) => (
                  <button
                    key={secLetter}
                    type="button"
                    onClick={() => handleAddSection(secLetter)}
                    className="px-2 py-0.5 text-[10px] bg-white border border-gray-200 rounded text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 font-medium"
                  >
                    Section {secLetter}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  placeholder="Custom (e.g. A, B, CS-1)"
                  value={newSecName}
                  onChange={(e) => setNewSecName(e.target.value.toUpperCase())}
                  className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-gray-300 focus:outline-none focus:border-emerald-600 bg-white uppercase font-mono"
                  disabled={isPending}
                />
                <button
                  type="button"
                  onClick={() => handleAddSection()}
                  disabled={!newSecName.trim() || isPending}
                  className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          {/* List or Placeholder */}
          <div className="flex-1 p-2 space-y-1 overflow-y-auto max-h-[500px]">
            {!activeSemester ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center text-gray-400">
                <span className="text-2xl mb-1">👈</span>
                <p className="text-xs font-medium">Select a Semester</p>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Choose a semester from column 3 to assign sections and batches.
                </p>
              </div>
            ) : activeSemester.sections.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-400 italic">
                No sections yet in "{activeSemester.name}". Click "+ Add" above.
              </div>
            ) : (
              activeSemester.sections.map((section) => {
                const isEditing = editingSecId === section.id;

                if (isEditing) {
                  return (
                    <div key={section.id} className="p-2 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
                      <input
                        type="text"
                        value={editSecName}
                        onChange={(e) => setEditSecName(e.target.value.toUpperCase())}
                        className="w-full text-xs px-2 py-1 rounded border border-gray-300 focus:outline-none focus:border-emerald-600 bg-white font-mono uppercase"
                        autoFocus
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => setEditingSecId(null)}
                          className="px-2 py-0.5 text-xs text-gray-500 hover:text-gray-700"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleEditSection(section)}
                          className="px-2.5 py-0.5 text-xs bg-emerald-600 text-white rounded font-medium"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={section.id}
                    className="group w-full text-left p-2.5 rounded-lg text-xs font-semibold bg-gray-50 border border-gray-100 flex items-center justify-between gap-2 hover:bg-emerald-50/50 hover:border-emerald-200 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded text-[11px]">
                        § {section.name}
                      </span>
                      <span className="text-gray-700 truncate">Section {section.name}</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                      <button
                        title="Edit name"
                        onClick={() => {
                          setEditingSecId(section.id);
                          setEditSecName(section.name);
                        }}
                        className="p-1 rounded text-gray-400 hover:text-emerald-700 hover:bg-emerald-100"
                      >
                        ✎
                      </button>
                      <button
                        title="Delete"
                        onClick={() => handleDeleteSection(section)}
                        className="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

