"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { completeOnboarding } from "@/app/actions/onboarding";
import {
  getPublicCourses,
  getPublicSemesters,
  getPublicSections,
} from "@/app/actions/academic-structure";
import { CourseItem, SemesterItem, SectionItem } from "@/types/academic";

interface DepartmentOption {
  _id: string;
  name: string;
}

interface OnboardingFormProps {
  departments: DepartmentOption[];
  userFullName?: string;
  userEmail?: string;
}

export default function OnboardingForm({
  departments,
  userFullName,
  userEmail,
}: OnboardingFormProps) {
  const router = useRouter();
  const { user } = useUser();
  const [isPending, startTransition] = useTransition();

  // Form Fields
  const [rollNumber, setRollNumber] = useState("");
  const [selectedDeptId, setSelectedDeptId] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedSemesterId, setSelectedSemesterId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");

  // Cascading Dynamic Options
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [semesters, setSemesters] = useState<SemesterItem[]>([]);
  const [sections, setSections] = useState<SectionItem[]>([]);

  // Loading States for Cascading Fetching
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingSemesters, setLoadingSemesters] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);

  // Status & Error
  const [error, setError] = useState<string | null>(null);

  // ─── Cascading Effect: Department -> Courses ────────────────────────────────
  useEffect(() => {
    if (!selectedDeptId) {
      setCourses([]);
      setSelectedCourseId("");
      setSemesters([]);
      setSelectedSemesterId("");
      setSections([]);
      setSelectedSectionId("");
      return;
    }

    let isMounted = true;
    setLoadingCourses(true);
    setSelectedCourseId("");
    setSemesters([]);
    setSelectedSemesterId("");
    setSections([]);
    setSelectedSectionId("");

    getPublicCourses(selectedDeptId)
      .then((data) => {
        if (isMounted) {
          setCourses(data);
          setLoadingCourses(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load courses:", err);
        if (isMounted) {
          setCourses([]);
          setLoadingCourses(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedDeptId]);

  // ─── Cascading Effect: Course -> Semesters ──────────────────────────────────
  useEffect(() => {
    if (!selectedCourseId) {
      setSemesters([]);
      setSelectedSemesterId("");
      setSections([]);
      setSelectedSectionId("");
      return;
    }

    let isMounted = true;
    setLoadingSemesters(true);
    setSelectedSemesterId("");
    setSections([]);
    setSelectedSectionId("");

    getPublicSemesters(selectedCourseId)
      .then((data) => {
        if (isMounted) {
          setSemesters(data);
          setLoadingSemesters(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load semesters:", err);
        if (isMounted) {
          setSemesters([]);
          setLoadingSemesters(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCourseId]);

  // ─── Cascading Effect: Semester -> Sections ─────────────────────────────────
  useEffect(() => {
    if (!selectedSemesterId) {
      setSections([]);
      setSelectedSectionId("");
      return;
    }

    let isMounted = true;
    setLoadingSections(true);
    setSelectedSectionId("");

    getPublicSections(selectedSemesterId)
      .then((data) => {
        if (isMounted) {
          setSections(data);
          setLoadingSections(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load sections:", err);
        if (isMounted) {
          setSections([]);
          setLoadingSections(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedSemesterId]);

  // ─── Handle Form Submission ─────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanRoll = rollNumber.trim().toUpperCase();
    if (!cleanRoll) {
      setError("Please enter your University Roll Number.");
      return;
    }

    if (!selectedDeptId) {
      setError("Please select your Department.");
      return;
    }

    if (!selectedCourseId) {
      setError("Please select your Course / Branch.");
      return;
    }

    if (!selectedSemesterId) {
      setError("Please select your current Semester.");
      return;
    }

    startTransition(async () => {
      const res = await completeOnboarding({
        rollNumber: cleanRoll,
        departmentId: selectedDeptId,
        courseId: selectedCourseId,
        semesterId: selectedSemesterId,
        sectionId: selectedSectionId || undefined,
      });

      if (res.success) {
        try {
          if (user) await user.reload();
        } catch (err) {
          console.warn("[OnboardingForm] User reload error:", err);
        }
        // Enforce full-page navigation to reset router cache and evaluate fresh session state
        window.location.href = "/dashboard";
      } else {
        setError(res.message || "Failed to complete onboarding. Please try again.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* User greeting badge */}
      <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-4 text-sm text-indigo-900 flex items-center justify-between">
        <div>
          <p className="font-semibold text-indigo-950">Welcome, {userFullName || "Student"}!</p>
          <p className="text-xs text-indigo-700">{userEmail}</p>
        </div>
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-200/60 text-indigo-800">
          Academic Verification
        </span>
      </div>

      {/* Error alert */}
      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 p-3.5 text-sm text-red-700 flex items-start gap-2.5 animate-fadeIn"
        >
          <svg className="h-5 w-5 text-red-500 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
              clipRule="evenodd"
            />
          </svg>
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* ── Field 1: University Roll Number ── */}
      <div>
        <label htmlFor="rollNumber" className="block text-sm font-semibold text-gray-800 mb-1">
          University Roll Number <span className="text-red-500">*</span>
        </label>
        <input
          id="rollNumber"
          type="text"
          required
          placeholder="e.g. 21BCSE042 or 2023CS101"
          value={rollNumber}
          onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
          className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-mono text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 transition-all uppercase"
          disabled={isPending}
        />
        <p className="mt-1 text-xs text-gray-500">
          Must match your official university identity card or admission register.
        </p>
      </div>

      {/* ── Field 2: Dropdown 1 (Department) ── */}
      <div>
        <label htmlFor="department" className="block text-sm font-semibold text-gray-800 mb-1">
          1. Department / Faculty <span className="text-red-500">*</span>
        </label>
        <select
          id="department"
          value={selectedDeptId}
          onChange={(e) => setSelectedDeptId(e.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 transition-all"
          disabled={isPending}
        >
          <option value="">-- Select Your Department --</option>
          {departments.map((dept) => (
            <option key={dept._id} value={dept._id}>
              {dept.name}
            </option>
          ))}
        </select>
        {departments.length === 0 && (
          <p className="mt-1 text-xs text-amber-600">
            No departments found. An administrator must configure academic departments.
          </p>
        )}
      </div>

      {/* ── Field 3: Dropdown 2 (Course / Branch) ── */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="course" className="block text-sm font-semibold text-gray-800">
            2. Course / Branch <span className="text-red-500">*</span>
          </label>
          {loadingCourses && (
            <span className="text-xs text-indigo-600 flex items-center gap-1 font-medium">
              <span className="h-3 w-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              Loading branches...
            </span>
          )}
        </div>
        <select
          id="course"
          value={selectedCourseId}
          onChange={(e) => setSelectedCourseId(e.target.value)}
          disabled={!selectedDeptId || loadingCourses || isPending}
          className={`w-full rounded-lg border px-3.5 py-2.5 text-sm transition-all ${
            !selectedDeptId
              ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
              : "bg-white text-gray-900 border-gray-300 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          }`}
        >
          <option value="">
            {!selectedDeptId
              ? "← Select a Department first"
              : loadingCourses
              ? "Fetching branches..."
              : courses.length === 0
              ? "No courses available under this department"
              : "-- Select Your Course / Branch --"}
          </option>
          {courses.map((crs) => (
            <option key={crs.id} value={crs.id}>
              {crs.name}
            </option>
          ))}
        </select>
        {selectedDeptId && !loadingCourses && courses.length === 0 && (
          <p className="mt-1 text-xs text-amber-600 italic">
            No courses/branches configured under this department yet.
          </p>
        )}
      </div>

      {/* ── Field 4: Dropdown 3 (Semester) ── */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="semester" className="block text-sm font-semibold text-gray-800">
            3. Current Semester <span className="text-red-500">*</span>
          </label>
          {loadingSemesters && (
            <span className="text-xs text-indigo-600 flex items-center gap-1 font-medium">
              <span className="h-3 w-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              Loading semesters...
            </span>
          )}
        </div>
        <select
          id="semester"
          value={selectedSemesterId}
          onChange={(e) => setSelectedSemesterId(e.target.value)}
          disabled={!selectedCourseId || loadingSemesters || isPending}
          className={`w-full rounded-lg border px-3.5 py-2.5 text-sm transition-all ${
            !selectedCourseId
              ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
              : "bg-white text-gray-900 border-gray-300 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          }`}
        >
          <option value="">
            {!selectedCourseId
              ? "← Select a Branch / Course first"
              : loadingSemesters
              ? "Fetching semesters..."
              : semesters.length === 0
              ? "No semesters configured for this course"
              : "-- Select Your Current Semester --"}
          </option>
          {semesters.map((sem) => (
            <option key={sem.id} value={sem.id}>
              {sem.name}
            </option>
          ))}
        </select>
        {selectedCourseId && !loadingSemesters && semesters.length === 0 && (
          <p className="mt-1 text-xs text-amber-600 italic">
            No semesters configured for this course yet.
          </p>
        )}
      </div>

      {/* ── Field 5: Dropdown 4 (Section / Batch) ── */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="section" className="block text-sm font-semibold text-gray-800">
            4. Section / Batch{" "}
            <span className="text-gray-400 font-normal">
              {sections.length > 0 ? "(Select your batch)" : "(Optional)"}
            </span>
          </label>
          {loadingSections && (
            <span className="text-xs text-indigo-600 flex items-center gap-1 font-medium">
              <span className="h-3 w-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              Loading sections...
            </span>
          )}
        </div>
        <select
          id="section"
          value={selectedSectionId}
          onChange={(e) => setSelectedSectionId(e.target.value)}
          disabled={!selectedSemesterId || loadingSections || isPending}
          className={`w-full rounded-lg border px-3.5 py-2.5 text-sm transition-all ${
            !selectedSemesterId
              ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
              : "bg-white text-gray-900 border-gray-300 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          }`}
        >
          <option value="">
            {!selectedSemesterId
              ? "← Select a Semester first"
              : loadingSections
              ? "Fetching sections..."
              : sections.length === 0
              ? "General Section / None assigned"
              : "-- Select Section / Batch --"}
          </option>
          {sections.map((sec) => (
            <option key={sec.id} value={sec.id}>
              Section {sec.name}
            </option>
          ))}
        </select>
      </div>

      {/* ── Submit Button ── */}
      <div className="pt-3">
        <button
          type="submit"
          disabled={isPending || !selectedDeptId || !selectedCourseId || !selectedSemesterId || !rollNumber.trim()}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150"
        >
          {isPending ? (
            <>
              <svg className="h-4 w-4 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              <span>Verifying and Linking Profile...</span>
            </>
          ) : (
            <>
              <span>Complete Setup & Enter Campus</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
