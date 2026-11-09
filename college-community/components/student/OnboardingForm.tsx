"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeOnboarding } from "@/app/actions/onboarding";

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
  const [isPending, startTransition] = useTransition();

  const [rollNumber, setRollNumber] = useState("");
  const [selectedDept, setSelectedDept] = useState(
    departments.length > 0 ? departments[0].name : "Computer Science & Engineering"
  );
  const [isCustomDept, setIsCustomDept] = useState(false);
  const [customDept, setCustomDept] = useState("");
  const [semester, setSemester] = useState("Semester 1");
  const [section, setSection] = useState("");
  const [error, setError] = useState<string | null>(null);

  const semesterOptions = [
    "Semester 1 (1st Year)",
    "Semester 2 (1st Year)",
    "Semester 3 (2nd Year)",
    "Semester 4 (2nd Year)",
    "Semester 5 (3rd Year)",
    "Semester 6 (3rd Year)",
    "Semester 7 (4th Year)",
    "Semester 8 (4th Year)",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalDept = isCustomDept ? customDept.trim() : selectedDept.trim();

    if (!rollNumber.trim()) {
      setError("Please enter your University Roll Number.");
      return;
    }
    if (!finalDept) {
      setError("Please select or enter your Department/Branch.");
      return;
    }
    if (!semester) {
      setError("Please select your current Semester.");
      return;
    }

    startTransition(async () => {
      const res = await completeOnboarding({
        rollNumber: rollNumber.trim(),
        department: finalDept,
        semester: semester.trim(),
        section: section.trim(),
      });

      if (res.success) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setError(res.message || "Something went wrong. Please try again.");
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
          Account Setup
        </span>
      </div>

      {/* Error alert */}
      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 flex items-start gap-2"
        >
          <svg className="h-5 w-5 text-red-500 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* University Roll Number */}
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
          Used to link your academic records, attendance, and batch identity.
        </p>
      </div>

      {/* Branch / Department */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="department" className="block text-sm font-semibold text-gray-800">
            Department / Branch <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => setIsCustomDept(!isCustomDept)}
            className="text-xs text-indigo-600 hover:text-indigo-800 hover:underline font-medium"
          >
            {isCustomDept ? "← Select from list" : "Other branch?"}
          </button>
        </div>

        {isCustomDept ? (
          <input
            id="customDept"
            type="text"
            required
            placeholder="Type your Branch (e.g. Mechanical Engineering)"
            value={customDept}
            onChange={(e) => setCustomDept(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 transition-all"
            disabled={isPending}
          />
        ) : (
          <select
            id="department"
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 transition-all"
            disabled={isPending}
          >
            {departments.length > 0 ? (
              departments.map((dept) => (
                <option key={dept._id} value={dept.name}>
                  {dept.name}
                </option>
              ))
            ) : (
              <>
                <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electronics & Communication">Electronics & Communication</option>
                <option value="Electrical Engineering">Electrical Engineering</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Civil Engineering">Civil Engineering</option>
              </>
            )}
          </select>
        )}
      </div>

      {/* Semester / Year & Section Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="semester" className="block text-sm font-semibold text-gray-800 mb-1">
            Current Semester <span className="text-red-500">*</span>
          </label>
          <select
            id="semester"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 transition-all"
            disabled={isPending}
          >
            {semesterOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="section" className="block text-sm font-semibold text-gray-800 mb-1">
            Section / Batch <span className="text-gray-400 font-normal">(Optional)</span>
          </label>
          <input
            id="section"
            type="text"
            placeholder="e.g. A, B, or CS-1"
            value={section}
            onChange={(e) => setSection(e.target.value.toUpperCase())}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 transition-all uppercase"
            disabled={isPending}
          />
        </div>
      </div>

      {/* Submit Button */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-150"
        >
          {isPending ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              <span>Linking your profile...</span>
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

