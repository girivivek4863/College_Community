"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import ToastContainer, { type ToastMessage } from "@/components/admin/Toast";
import {
  getFilteredStudents,
  updateStudentDetailsByAdmin,
  updateStudentVerificationStatus,
  type AdminStudentItem,
  type StudentVerificationStats,
} from "@/app/actions/admin-students";
import type { AcademicDeptOption } from "@/types/audience";
import type { StudentVerificationStatus } from "@/lib/student-verification";

interface StudentVerificationManagerProps {
  initialStats: StudentVerificationStats;
  initialStudents: AdminStudentItem[];
  departments: AcademicDeptOption[];
}

type StatusTab = "all" | StudentVerificationStatus;

interface StudentEditFormState {
  name: string;
  universityRollNo: string;
  studentId: string;
  classRollNo: string;
  departmentId: string;
  courseId: string;
  semesterId: string;
  sectionId: string;
  mobile: string;
  officialEmail: string;
  personalEmail: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
}

function normalizeDateInput(raw: string): string {
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function buildEditFormFromStudent(student: AdminStudentItem): StudentEditFormState {
  return {
    name: student.name || "",
    universityRollNo: student.universityRollNo || student.rollNumber || "",
    studentId: student.studentId || "",
    classRollNo: student.classRollNo || "",
    departmentId: student.department?.id || "",
    courseId: student.course?.id || "",
    semesterId: student.semester?.id || "",
    sectionId: student.section?.id || "",
    mobile: student.mobile || "",
    officialEmail: student.officialEmail || "",
    personalEmail: student.personalEmail || "",
    dateOfBirth: normalizeDateInput(student.dateOfBirth),
    gender: student.gender || "",
    bloodGroup: student.bloodGroup || "",
  };
}

function isPdfDocument(url: string): boolean {
  const lower = url.toLowerCase();
  return lower.includes(".pdf") || lower.includes("/raw/upload/");
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "S"
  );
}

function StatusBadge({ status }: { status: StudentVerificationStatus }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
        Verified
      </span>
    );
  }
  if (status === "blocked") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
        <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
        Blocked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Unverified
    </span>
  );
}

function IdCardPreviewSlot({
  title,
  subtitle,
  url,
  studentName,
  emptyText,
}: {
  title: string;
  subtitle: string;
  url: string;
  studentName: string;
  emptyText: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-gray-900">{title}</p>
          <p className="text-[11px] text-gray-500">{subtitle}</p>
        </div>
        {url ? (
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
            Uploaded
          </span>
        ) : (
          <span className="text-[10px] font-semibold text-gray-500 bg-gray-200/80 px-2 py-0.5 rounded-full shrink-0">
            Missing
          </span>
        )}
      </div>

      {url ? (
        isPdfDocument(url) ? (
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-4 flex flex-col items-center justify-center text-center gap-3 min-h-[180px]">
            <div className="h-11 w-11 rounded-xl bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center">
              PDF
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">PDF Document Uploaded</p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Open in a new tab to inspect clearly.
              </p>
            </div>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
            >
              <span>Open PDF in New Tab</span>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-center bg-white rounded-lg border border-gray-200 p-2 h-52 overflow-hidden">
              <img
                src={url}
                alt={`${studentName} — ${title}`}
                className="max-h-full w-auto object-contain rounded"
              />
            </div>
            <div className="flex justify-end">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 border border-indigo-200 hover:bg-indigo-50 transition"
              >
                <span>Open Full Size</span>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </a>
            </div>
          </>
        )
      ) : (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white/70 p-6 flex items-center justify-center text-center min-h-[180px]">
          <p className="text-xs font-medium text-gray-500">{emptyText}</p>
        </div>
      )}
    </div>
  );
}

export default function StudentVerificationManager({
  initialStats,
  initialStudents,
  departments,
}: StudentVerificationManagerProps) {
  const [stats, setStats] = useState<StudentVerificationStats>(initialStats);
  const [students, setStudents] = useState<AdminStudentItem[]>(initialStudents);
  const [isLoadingList, setIsLoadingList] = useState(false);

  // Cascading hierarchy filter state
  const [departmentId, setDepartmentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [sectionId, setSectionId] = useState("");

  // Client-side quick search & status tab
  const [searchQuery, setSearchQuery] = useState("");
  const [statusTab, setStatusTab] = useState<StatusTab>("all");

  // Modal, edit details & status update state
  const [selectedStudent, setSelectedStudent] = useState<AdminStudentItem | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<StudentVerificationStatus | null>(null);
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [editForm, setEditForm] = useState<StudentEditFormState | null>(null);
  const [modalFeedback, setModalFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const openStudentModal = useCallback((student: AdminStudentItem) => {
    setSelectedStudent(student);
    setModalFeedback(null);
    setIsEditingDetails(false);
    setEditForm(null);
  }, []);

  const closeStudentModal = useCallback(() => {
    if (isSavingDetails) return;
    setSelectedStudent(null);
    setModalFeedback(null);
    setIsEditingDetails(false);
    setEditForm(null);
  }, [isSavingDetails]);

  // Close review modal on Escape key
  useEffect(() => {
    if (!selectedStudent) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeStudentModal();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedStudent, closeStudentModal]);

  // Cascading dropdown options derived from Academic Structure tree
  const selectedDept = useMemo(
    () => departments.find((d) => d.id === departmentId) || null,
    [departments, departmentId]
  );
  const availableCourses = useMemo(() => selectedDept?.courses || [], [selectedDept]);

  const selectedCourse = useMemo(
    () => availableCourses.find((c) => c.id === courseId) || null,
    [availableCourses, courseId]
  );
  const availableSemesters = useMemo(() => selectedCourse?.semesters || [], [selectedCourse]);

  const selectedSemester = useMemo(
    () => availableSemesters.find((s) => s.id === semesterId) || null,
    [availableSemesters, semesterId]
  );
  const availableSections = useMemo(() => selectedSemester?.sections || [], [selectedSemester]);

  const fetchStudentsForHierarchy = useCallback(
    async (nextFilters: {
      departmentId?: string;
      courseId?: string;
      semesterId?: string;
      sectionId?: string;
    }) => {
      setIsLoadingList(true);
      try {
        const result = await getFilteredStudents(nextFilters);
        setStudents(result);
      } catch (err) {
        console.error("[StudentVerificationManager] Failed to load students:", err);
        addToast("Failed to load students for the selected filters.", "error");
      } finally {
        setIsLoadingList(false);
      }
    },
    [addToast]
  );

  const handleDepartmentChange = (nextDeptId: string) => {
    setDepartmentId(nextDeptId);
    setCourseId("");
    setSemesterId("");
    setSectionId("");
    void fetchStudentsForHierarchy({ departmentId: nextDeptId || undefined });
  };

  const handleCourseChange = (nextCourseId: string) => {
    setCourseId(nextCourseId);
    setSemesterId("");
    setSectionId("");
    void fetchStudentsForHierarchy({
      departmentId: departmentId || undefined,
      courseId: nextCourseId || undefined,
    });
  };

  const handleSemesterChange = (nextSemesterId: string) => {
    setSemesterId(nextSemesterId);
    setSectionId("");
    void fetchStudentsForHierarchy({
      departmentId: departmentId || undefined,
      courseId: courseId || undefined,
      semesterId: nextSemesterId || undefined,
    });
  };

  const handleSectionChange = (nextSectionId: string) => {
    setSectionId(nextSectionId);
    void fetchStudentsForHierarchy({
      departmentId: departmentId || undefined,
      courseId: courseId || undefined,
      semesterId: semesterId || undefined,
      sectionId: nextSectionId || undefined,
    });
  };

  const handleResetFilters = () => {
    setDepartmentId("");
    setCourseId("");
    setSemesterId("");
    setSectionId("");
    setSearchQuery("");
    setStatusTab("all");
    void fetchStudentsForHierarchy({});
  };

  // Apply quick search across current hierarchy results
  const searchedStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.officialEmail.toLowerCase().includes(q) ||
        s.personalEmail.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.universityRollNo.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery]);

  // Cohort counts per status for tabs
  const cohortCounts = useMemo(() => {
    let verified = 0;
    let unverified = 0;
    let blocked = 0;
    for (const s of searchedStudents) {
      if (s.verificationStatus === "verified") verified++;
      else if (s.verificationStatus === "blocked") blocked++;
      else unverified++;
    }
    return {
      all: searchedStudents.length,
      unverified,
      verified,
      blocked,
    };
  }, [searchedStudents]);

  // Final list for the selected status tab
  const visibleStudents = useMemo(() => {
    if (statusTab === "all") return searchedStudents;
    return searchedStudents.filter((s) => s.verificationStatus === statusTab);
  }, [searchedStudents, statusTab]);

  const handleUpdateStatus = async (status: StudentVerificationStatus) => {
    if (!selectedStudent || updatingStatus) return;

    setUpdatingStatus(status);
    setModalFeedback(null);

    try {
      const res = await updateStudentVerificationStatus({
        studentId: selectedStudent.id,
        status,
      });

      if (res.success && res.student) {
        const updatedStudent = res.student;
        setSelectedStudent(updatedStudent);
        setStudents((prev) =>
          prev.map((item) => (item.id === updatedStudent.id ? updatedStudent : item))
        );
        if (res.stats) {
          setStats(res.stats);
        }
        setModalFeedback({ type: "success", message: res.message });
        addToast(res.message, "success");
      } else {
        const errMsg = res.message || "Failed to update verification status.";
        setModalFeedback({ type: "error", message: errMsg });
        addToast(errMsg, "error");
      }
    } catch (err) {
      console.error("[StudentVerificationManager] Status update failed:", err);
      const errMsg =
        err instanceof Error ? err.message : "Unexpected error updating verification status.";
      setModalFeedback({ type: "error", message: errMsg });
      addToast(errMsg, "error");
    } finally {
      setUpdatingStatus(null);
    }
  };

  // Cascading hierarchy options inside the Admin Edit Details modal form
  const editDept = useMemo(
    () => (editForm ? departments.find((d) => d.id === editForm.departmentId) || null : null),
    [departments, editForm]
  );
  const editAvailableCourses = useMemo(() => editDept?.courses || [], [editDept]);

  const editCourse = useMemo(
    () => (editForm ? editAvailableCourses.find((c) => c.id === editForm.courseId) || null : null),
    [editAvailableCourses, editForm]
  );
  const editAvailableSemesters = useMemo(() => editCourse?.semesters || [], [editCourse]);

  const editSemester = useMemo(
    () =>
      editForm ? editAvailableSemesters.find((s) => s.id === editForm.semesterId) || null : null,
    [editAvailableSemesters, editForm]
  );
  const editAvailableSections = useMemo(() => editSemester?.sections || [], [editSemester]);

  const startEditDetails = () => {
    if (!selectedStudent) return;
    setEditForm(buildEditFormFromStudent(selectedStudent));
    setModalFeedback(null);
    setIsEditingDetails(true);
  };

  const cancelEditDetails = () => {
    if (isSavingDetails) return;
    setIsEditingDetails(false);
    setEditForm(null);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !editForm || isSavingDetails) return;

    if (!editForm.name.trim()) {
      setModalFeedback({ type: "error", message: "Student full name cannot be empty." });
      return;
    }
    if (!editForm.universityRollNo.trim()) {
      setModalFeedback({ type: "error", message: "University Roll No cannot be empty." });
      return;
    }

    setIsSavingDetails(true);
    setModalFeedback(null);

    try {
      const res = await updateStudentDetailsByAdmin({
        id: selectedStudent.id,
        name: editForm.name,
        universityRollNo: editForm.universityRollNo,
        studentId: editForm.studentId,
        classRollNo: editForm.classRollNo,
        departmentId: editForm.departmentId,
        courseId: editForm.courseId,
        semesterId: editForm.semesterId,
        sectionId: editForm.sectionId,
        mobile: editForm.mobile,
        officialEmail: editForm.officialEmail,
        personalEmail: editForm.personalEmail,
        dateOfBirth: editForm.dateOfBirth,
        gender: editForm.gender,
        bloodGroup: editForm.bloodGroup,
      });

      if (res.success && res.student) {
        const updated = res.student;
        setSelectedStudent(updated);
        setStudents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setIsEditingDetails(false);
        setEditForm(null);
        setModalFeedback({ type: "success", message: res.message });
        addToast(res.message, "success");
      } else {
        const errMsg = res.message || "Failed to update student details.";
        setModalFeedback({ type: "error", message: errMsg });
        addToast(errMsg, "error");
      }
    } catch (err) {
      console.error("[StudentVerificationManager] Save details failed:", err);
      const errMsg =
        err instanceof Error ? err.message : "Unexpected error updating student details.";
      setModalFeedback({ type: "error", message: errMsg });
      addToast(errMsg, "error");
    } finally {
      setIsSavingDetails(false);
    }
  };

  const hasActiveFilters = Boolean(
    departmentId || courseId || semesterId || sectionId || searchQuery.trim()
  );

  const formatHierarchy = (s: AdminStudentItem) => {
    const parts = [
      s.department?.name,
      s.course?.name || s.branch,
      s.semester?.name || s.yearOrSemester,
      s.section?.name ? `Sec ${s.section.name}` : undefined,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(" › ") : "Not Assigned";
  };

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* ── Section A: Student Verification Overview Cards ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Student Verification Overview
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Live verification counts across all registered student accounts
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {/* Total Students */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-lg p-2.5 bg-indigo-50 text-indigo-700">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
              </div>
              <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                All Accounts
              </span>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold tracking-tight text-gray-900">{stats.total}</p>
              <p className="mt-0.5 text-xs font-medium text-gray-500">Total Students</p>
            </div>
          </div>

          {/* Verified Students */}
          <div className="rounded-xl border border-emerald-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-lg p-2.5 bg-emerald-50 text-emerald-700">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
                </svg>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                Approved
              </span>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold tracking-tight text-emerald-700">{stats.verified}</p>
              <p className="mt-0.5 text-xs font-medium text-gray-500">Verified Students</p>
            </div>
          </div>

          {/* Unverified Students */}
          <div className="rounded-xl border border-amber-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-lg p-2.5 bg-amber-50 text-amber-700">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                Pending Review
              </span>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold tracking-tight text-amber-700">{stats.unverified}</p>
              <p className="mt-0.5 text-xs font-medium text-gray-500">Unverified Students</p>
            </div>
          </div>

          {/* Blocked Students */}
          <div className="rounded-xl border border-red-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-lg p-2.5 bg-red-50 text-red-700">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
              </div>
              <span className="text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-full">
                Restricted
              </span>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold tracking-tight text-red-700">{stats.blocked}</p>
              <p className="mt-0.5 text-xs font-medium text-gray-500">Blocked Students</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section B: Cascading Student Directory & Verification ── */}
      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 bg-gray-50/70 px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Student Directory &amp; Verification
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Filter students by Department, Course, Semester, and Section to review ID cards and verify accounts.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition shadow-xs"
            >
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Cascading Filters + Search */}
        <div className="p-6 border-b border-gray-100 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Department */}
            <div>
              <label
                htmlFor="filter-dept"
                className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1.5"
              >
                Department
              </label>
              <select
                id="filter-dept"
                value={departmentId}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Course / Branch */}
            <div>
              <label
                htmlFor="filter-course"
                className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1.5"
              >
                Course / Branch
              </label>
              <select
                id="filter-course"
                value={courseId}
                disabled={!departmentId}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                <option value="">
                  {departmentId ? "All Courses" : "Select Department first"}
                </option>
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Semester */}
            <div>
              <label
                htmlFor="filter-semester"
                className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1.5"
              >
                Semester
              </label>
              <select
                id="filter-semester"
                value={semesterId}
                disabled={!courseId}
                onChange={(e) => handleSemesterChange(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                <option value="">
                  {courseId ? "All Semesters" : "Select Course first"}
                </option>
                {availableSemesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Section */}
            <div>
              <label
                htmlFor="filter-section"
                className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1.5"
              >
                Section
              </label>
              <select
                id="filter-section"
                value={sectionId}
                disabled={!semesterId}
                onChange={(e) => handleSectionChange(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                <option value="">
                  {semesterId ? "All Sections" : "Select Semester first"}
                </option>
                {availableSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    Section {sec.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Search + Status Tabs */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
            {/* Status Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1 rounded-xl w-fit">
              {(
                [
                  { key: "all", label: "All", count: cohortCounts.all, activeCls: "bg-white text-gray-900 shadow-xs" },
                  { key: "unverified", label: "Unverified", count: cohortCounts.unverified, activeCls: "bg-amber-500 text-white shadow-xs" },
                  { key: "verified", label: "Verified", count: cohortCounts.verified, activeCls: "bg-emerald-600 text-white shadow-xs" },
                  { key: "blocked", label: "Blocked", count: cohortCounts.blocked, activeCls: "bg-red-600 text-white shadow-xs" },
                ] as const
              ).map((tab) => {
                const isActive = statusTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isActive ? tab.activeCls : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        isActive ? "bg-black/15 text-current" : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick Search */}
            <div className="relative w-full lg:w-72">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, roll no, or email..."
                className="w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 py-2 text-xs text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Students Table */}
        <div className="relative">
          {isLoadingList && (
            <div className="px-6 py-3 bg-indigo-50/70 border-b border-indigo-100 flex items-center gap-2 text-xs font-semibold text-indigo-700">
              <div className="h-3.5 w-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <span>Loading matching students...</span>
            </div>
          )}

          {visibleStudents.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50/80 text-[11px] uppercase tracking-wider text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Student</th>
                    <th className="px-6 py-3 font-semibold">Roll &amp; ID</th>
                    <th className="px-6 py-3 font-semibold">Academic Cohort</th>
                    <th className="px-6 py-3 font-semibold">ID Card</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visibleStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50/70 transition">
                      {/* Student Avatar + Name + Email */}
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          {student.avatar ? (
                            <img
                              src={student.avatar}
                              alt={student.name}
                              className="h-9 w-9 rounded-full object-cover ring-1 ring-gray-200 shrink-0"
                            />
                          ) : (
                            <div className="h-9 w-9 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {getInitials(student.name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-900 truncate max-w-[180px]">
                              {student.name}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate max-w-[200px]">
                              {student.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Roll Number & Student ID */}
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <p className="text-xs font-mono font-bold text-gray-900">
                          {student.universityRollNo || student.rollNumber || "—"}
                        </p>
                        {student.studentId && student.studentId !== student.universityRollNo && (
                          <p className="text-[11px] font-mono text-gray-500">
                            ID: {student.studentId}
                          </p>
                        )}
                      </td>

                      {/* Academic Hierarchy */}
                      <td className="px-6 py-3.5">
                        <span className="text-xs font-medium text-gray-700">
                          {formatHierarchy(student)}
                        </span>
                      </td>

                      {/* ID Card Indicator */}
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        {student.idCardUrl && student.idCardBackUrl ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                            2/2 Uploaded
                          </span>
                        ) : student.idCardUrl || student.idCardBackUrl ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
                            1/2 Partial
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-500">
                            No ID
                          </span>
                        )}
                      </td>

                      {/* Verification Status Pill */}
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <StatusBadge status={student.verificationStatus} />
                      </td>

                      {/* View Details Button */}
                      <td className="px-6 py-3.5 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => openStudentModal(student)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 border border-indigo-200/80 transition"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center space-y-1.5">
              <p className="text-sm font-semibold text-gray-800">
                No students match the current filters
              </p>
              <p className="text-xs text-gray-500">
                Try switching the status tab or resetting the academic hierarchy filters.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ── Section C: Student Full Details & ID Card Review Modal ── */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={closeStudentModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Student Verification Details"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200"
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-gray-100 px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {selectedStudent.avatar ? (
                  <img
                    src={selectedStudent.avatar}
                    alt={selectedStudent.name}
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-gray-200 shrink-0"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-indigo-600 text-white font-bold text-base flex items-center justify-center shrink-0">
                    {getInitials(selectedStudent.name)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-gray-900 truncate">
                      {selectedStudent.name}
                    </h3>
                    <StatusBadge status={selectedStudent.verificationStatus} />
                  </div>
                  <p className="text-xs text-gray-500 truncate">{selectedStudent.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isEditingDetails ? (
                  <button
                    type="button"
                    disabled={updatingStatus !== null}
                    onClick={startEditDetails}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition disabled:opacity-50"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                    </svg>
                    <span>Edit Details</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                    Editing Mode
                  </span>
                )}

                <button
                  type="button"
                  disabled={isSavingDetails}
                  onClick={closeStudentModal}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition disabled:opacity-40"
                  aria-label="Close modal"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {modalFeedback && (
                <div
                  role="alert"
                  className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
                    modalFeedback.type === "success"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-red-50 border-red-200 text-red-800"
                  }`}
                >
                  {modalFeedback.message}
                </div>
              )}

              {/* Academic & Profile Details Grid OR Editable Form */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Student Profile &amp; Academic Details
                  </h4>
                  {isEditingDetails && (
                    <span className="text-[11px] font-medium text-gray-500">
                      Fields marked * are required
                    </span>
                  )}
                </div>

                {isEditingDetails && editForm ? (
                  <form
                    onSubmit={handleSaveDetails}
                    className="rounded-2xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      {/* Full Name */}
                      <div>
                        <label
                          htmlFor="admin-edit-name"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Full Name *
                        </label>
                        <input
                          id="admin-edit-name"
                          type="text"
                          required
                          value={editForm.name}
                          onChange={(e) =>
                            setEditForm((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                      </div>

                      {/* University Roll No */}
                      <div>
                        <label
                          htmlFor="admin-edit-uni-roll"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          University Roll No *
                        </label>
                        <input
                          id="admin-edit-uni-roll"
                          type="text"
                          required
                          value={editForm.universityRollNo}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, universityRollNo: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-mono font-semibold text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                      </div>

                      {/* Student ID */}
                      <div>
                        <label
                          htmlFor="admin-edit-student-id"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Student ID
                        </label>
                        <input
                          id="admin-edit-student-id"
                          type="text"
                          value={editForm.studentId}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, studentId: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-mono font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                      </div>

                      {/* Class Roll No */}
                      <div>
                        <label
                          htmlFor="admin-edit-class-roll"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Class Roll No
                        </label>
                        <input
                          id="admin-edit-class-roll"
                          type="text"
                          value={editForm.classRollNo}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, classRollNo: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-mono font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                      </div>

                      {/* Mobile Number */}
                      <div>
                        <label
                          htmlFor="admin-edit-mobile"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Mobile Number
                        </label>
                        <input
                          id="admin-edit-mobile"
                          type="tel"
                          value={editForm.mobile}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, mobile: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-mono font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                      </div>

                      {/* Date of Birth */}
                      <div>
                        <label
                          htmlFor="admin-edit-dob"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Date of Birth
                        </label>
                        <input
                          id="admin-edit-dob"
                          type="date"
                          value={editForm.dateOfBirth}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, dateOfBirth: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                      </div>

                      {/* Official Email */}
                      <div>
                        <label
                          htmlFor="admin-edit-official-email"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Official Email
                        </label>
                        <input
                          id="admin-edit-official-email"
                          type="email"
                          value={editForm.officialEmail}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, officialEmail: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                      </div>

                      {/* Personal Email */}
                      <div>
                        <label
                          htmlFor="admin-edit-personal-email"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Personal Email
                        </label>
                        <input
                          id="admin-edit-personal-email"
                          type="email"
                          value={editForm.personalEmail}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, personalEmail: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                      </div>

                      {/* Gender */}
                      <div>
                        <label
                          htmlFor="admin-edit-gender"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Gender
                        </label>
                        <select
                          id="admin-edit-gender"
                          value={editForm.gender}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, gender: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        >
                          <option value="">-- Select Gender --</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>

                      {/* Blood Group */}
                      <div>
                        <label
                          htmlFor="admin-edit-blood-group"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Blood Group
                        </label>
                        <select
                          id="admin-edit-blood-group"
                          value={editForm.bloodGroup}
                          onChange={(e) =>
                            setEditForm((prev) =>
                              prev ? { ...prev, bloodGroup: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        >
                          <option value="">-- Select Blood Group --</option>
                          <option value="A+">A+</option>
                          <option value="A-">A-</option>
                          <option value="B+">B+</option>
                          <option value="B-">B-</option>
                          <option value="O+">O+</option>
                          <option value="O-">O-</option>
                          <option value="AB+">AB+</option>
                          <option value="AB-">AB-</option>
                        </select>
                      </div>

                      {/* 4 Cascading Academic Hierarchy Dropdowns */}
                      <div>
                        <label
                          htmlFor="admin-edit-department"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Department
                        </label>
                        <select
                          id="admin-edit-department"
                          value={editForm.departmentId}
                          onChange={(e) => {
                            const nextDeptId = e.target.value;
                            setEditForm((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    departmentId: nextDeptId,
                                    courseId: "",
                                    semesterId: "",
                                    sectionId: "",
                                  }
                                : prev
                            );
                          }}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                        >
                          <option value="">-- Select Department --</option>
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-edit-course"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Course
                        </label>
                        <select
                          id="admin-edit-course"
                          value={editForm.courseId}
                          disabled={!editForm.departmentId}
                          onChange={(e) => {
                            const nextCourseId = e.target.value;
                            setEditForm((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    courseId: nextCourseId,
                                    semesterId: "",
                                    sectionId: "",
                                  }
                                : prev
                            );
                          }}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none disabled:bg-gray-100 disabled:text-gray-400"
                        >
                          <option value="">
                            {editForm.departmentId ? "-- Select Course --" : "Select Department first"}
                          </option>
                          {editAvailableCourses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-edit-semester"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Semester
                        </label>
                        <select
                          id="admin-edit-semester"
                          value={editForm.semesterId}
                          disabled={!editForm.courseId}
                          onChange={(e) => {
                            const nextSemesterId = e.target.value;
                            setEditForm((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    semesterId: nextSemesterId,
                                    sectionId: "",
                                  }
                                : prev
                            );
                          }}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none disabled:bg-gray-100 disabled:text-gray-400"
                        >
                          <option value="">
                            {editForm.courseId ? "-- Select Semester --" : "Select Course first"}
                          </option>
                          {editAvailableSemesters.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-edit-section"
                          className="block text-[11px] font-bold uppercase tracking-wider text-gray-700 mb-1"
                        >
                          Section
                        </label>
                        <select
                          id="admin-edit-section"
                          value={editForm.sectionId}
                          disabled={!editForm.semesterId}
                          onChange={(e) => {
                            const nextSectionId = e.target.value;
                            setEditForm((prev) =>
                              prev ? { ...prev, sectionId: nextSectionId } : prev
                            );
                          }}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none disabled:bg-gray-100 disabled:text-gray-400"
                        >
                          <option value="">
                            {editForm.semesterId ? "-- Select Section --" : "Select Semester first"}
                          </option>
                          {editAvailableSections.map((sec) => (
                            <option key={sec.id} value={sec.id}>
                              Section {sec.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-indigo-200/70">
                      <button
                        type="button"
                        disabled={isSavingDetails}
                        onClick={cancelEditDetails}
                        className="rounded-xl bg-white hover:bg-gray-100 border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 transition disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingDetails}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:opacity-60"
                      >
                        {isSavingDetails && (
                          <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        )}
                        <span>{isSavingDetails ? "Saving..." : "Save Changes"}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">University Roll No</dt>
                      <dd className="text-gray-900 font-mono font-bold mt-0.5">
                        {selectedStudent.universityRollNo || selectedStudent.rollNumber || "Not Assigned"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">Student ID</dt>
                      <dd className="text-gray-900 font-mono font-semibold mt-0.5">
                        {selectedStudent.studentId || "Not Assigned"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">Class Roll No</dt>
                      <dd className="text-gray-900 font-mono font-semibold mt-0.5">
                        {selectedStudent.classRollNo || "Not Assigned"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3 sm:col-span-2 lg:col-span-3">
                      <dt className="text-gray-400 font-medium">Academic Hierarchy</dt>
                      <dd className="text-gray-900 font-semibold mt-0.5">
                        {formatHierarchy(selectedStudent)}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">Mobile Number</dt>
                      <dd className="text-gray-900 font-mono font-semibold mt-0.5">
                        {selectedStudent.mobile || "Not Provided"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">Official Email</dt>
                      <dd className="text-gray-900 font-medium mt-0.5 truncate" title={selectedStudent.officialEmail}>
                        {selectedStudent.officialEmail || "Not Provided"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">Personal Email</dt>
                      <dd className="text-gray-900 font-medium mt-0.5 truncate" title={selectedStudent.personalEmail}>
                        {selectedStudent.personalEmail || "Not Provided"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">Date of Birth</dt>
                      <dd className="text-gray-900 font-semibold mt-0.5">
                        {selectedStudent.dateOfBirth
                          ? new Date(selectedStudent.dateOfBirth).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "Not Provided"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">Gender / Blood Group</dt>
                      <dd className="text-gray-900 font-semibold mt-0.5">
                        {selectedStudent.gender || "—"} / {selectedStudent.bloodGroup || "—"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                      <dt className="text-gray-400 font-medium">Registered On</dt>
                      <dd className="text-gray-900 font-medium mt-0.5">
                        {new Date(selectedStudent.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {/* University ID Card Preview Panel (Front & Back Side-by-Side) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    University ID Card (Front &amp; Back)
                  </h4>
                  <span className="text-[11px] font-semibold text-gray-500">
                    {selectedStudent.idCardUrl && selectedStudent.idCardBackUrl
                      ? "2/2 Sides Uploaded"
                      : selectedStudent.idCardUrl || selectedStudent.idCardBackUrl
                      ? "1/2 Side Uploaded"
                      : "0/2 Sides Uploaded"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <IdCardPreviewSlot
                    title="Front Side"
                    subtitle="Photo & Student Info"
                    url={selectedStudent.idCardUrl}
                    studentName={selectedStudent.name}
                    emptyText="Front side not uploaded"
                  />
                  <IdCardPreviewSlot
                    title="Back Side (Barcode)"
                    subtitle="Barcode & Verification Details"
                    url={selectedStudent.idCardBackUrl}
                    studentName={selectedStudent.name}
                    emptyText="Back side not uploaded"
                  />
                </div>
              </div>

              {/* 3 Verification Action Buttons */}
              <div className="pt-4 border-t border-gray-100 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Update Verification Status
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Verified Button */}
                  <button
                    type="button"
                    disabled={updatingStatus !== null || isSavingDetails}
                    onClick={() => handleUpdateStatus("verified")}
                    className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition disabled:opacity-60 ${
                      selectedStudent.verificationStatus === "verified"
                        ? "bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-200 shadow-sm"
                        : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                    }`}
                  >
                    {updatingStatus === "verified" ? (
                      <div className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    )}
                    <span>
                      Verified
                      {selectedStudent.verificationStatus === "verified" && " (Active)"}
                    </span>
                  </button>

                  {/* Unverified Button */}
                  <button
                    type="button"
                    disabled={updatingStatus !== null || isSavingDetails}
                    onClick={() => handleUpdateStatus("unverified")}
                    className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition disabled:opacity-60 ${
                      selectedStudent.verificationStatus === "unverified"
                        ? "bg-amber-500 text-white border-amber-600 ring-2 ring-amber-200 shadow-sm"
                        : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                    }`}
                  >
                    {updatingStatus === "unverified" ? (
                      <div className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    )}
                    <span>
                      Unverified
                      {selectedStudent.verificationStatus === "unverified" && " (Active)"}
                    </span>
                  </button>

                  {/* Block Button */}
                  <button
                    type="button"
                    disabled={updatingStatus !== null || isSavingDetails}
                    onClick={() => handleUpdateStatus("blocked")}
                    className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition disabled:opacity-60 ${
                      selectedStudent.verificationStatus === "blocked"
                        ? "bg-red-600 text-white border-red-700 ring-2 ring-red-200 shadow-sm"
                        : "bg-red-50 text-red-800 border-red-200 hover:bg-red-100"
                    }`}
                  >
                    {updatingStatus === "blocked" ? (
                      <div className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                      </svg>
                    )}
                    <span>
                      Block
                      {selectedStudent.verificationStatus === "blocked" && " (Active)"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
