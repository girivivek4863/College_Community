"use client";

import { useState, useTransition } from "react";
import { StudentProfileData, updateStudentProfile } from "@/app/actions/student-profile";
import { getPublicSections } from "@/app/actions/academic-structure";

interface StudentProfileCardProps {
  initialProfile: StudentProfileData;
}

export default function StudentProfileCard({ initialProfile }: StudentProfileCardProps) {
  const [profile, setProfile] = useState<StudentProfileData>(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Form states
  const [mobileNumber, setMobileNumber] = useState(initialProfile.mobileNumber || "");
  const [selectedSemesterId, setSelectedSemesterId] = useState(
    initialProfile.semester?.id || ""
  );
  const [selectedSectionId, setSelectedSectionId] = useState(
    initialProfile.section?.id || ""
  );
  const [sectionsList, setSectionsList] = useState(initialProfile.availableSections || []);
  const [loadingSections, setLoadingSections] = useState(false);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const initials = profile.name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "S";

  // When semester changes during edit, dynamically load sections for that semester
  const handleSemesterChange = async (semId: string) => {
    setSelectedSemesterId(semId);
    setSelectedSectionId("");
    if (!semId) {
      setSectionsList([]);
      return;
    }
    setLoadingSections(true);
    try {
      const secs = await getPublicSections(semId);
      setSectionsList(secs);
    } catch (err) {
      console.error("Failed to load sections for semester:", err);
    } finally {
      setLoadingSections(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await updateStudentProfile({
        mobileNumber: mobileNumber.trim(),
        semesterId: selectedSemesterId || undefined,
        sectionId: selectedSectionId || undefined,
      });

      if (res.success) {
        setFeedback({ type: "success", message: res.message });
        setIsEditing(false);

        // Update local state display
        const updatedSem = initialProfile.availableSemesters.find((s) => s.id === selectedSemesterId);
        const updatedSec = sectionsList.find((s) => s.id === selectedSectionId);

        setProfile((prev) => ({
          ...prev,
          mobileNumber: mobileNumber.trim(),
          semester: updatedSem ? { id: updatedSem.id, name: updatedSem.name } : prev.semester,
          section: updatedSec ? { id: updatedSec.id, name: updatedSec.name } : prev.section,
        }));
      } else {
        setFeedback({ type: "error", message: res.message });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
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

      {/* ── Top Header Hero Card ── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* Avatar */}
          {profile.avatar ? (
            <img
              src={profile.avatar}
              alt={profile.name}
              className="h-24 w-24 rounded-2xl object-cover ring-4 ring-indigo-50 shadow-md shrink-0"
            />
          ) : (
            <div className="h-24 w-24 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-extrabold text-2xl flex items-center justify-center ring-4 ring-indigo-50 shadow-md shrink-0">
              {initials}
            </div>
          )}

          {/* Core Identity Info */}
          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                  {profile.name}
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">{profile.email}</p>
              </div>

              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs transition border border-indigo-200/80 self-center sm:self-auto"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                  </svg>
                  <span>Edit Profile</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs transition self-center sm:self-auto"
                >
                  Cancel
                </button>
              )}
            </div>

            {/* Badges */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                Roll: {profile.rollNumber}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                Verified Student
              </span>
              {profile.mobileNumber && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-mono text-gray-600 bg-gray-100">
                  📱 {profile.mobileNumber}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Academic Structure Hierarchy Grid ── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <span>🏛️</span>
            <span>Academic Hierarchy</span>
          </h2>
          <span className="text-xs text-gray-400">Institutional Mapping</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Department */}
          <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 block mb-1">
              Department
            </span>
            <p className="text-sm font-bold text-gray-900">
              {profile.department?.name || "Not Assigned"}
            </p>
          </div>

          {/* Course / Branch */}
          <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block mb-1">
              Course / Branch
            </span>
            <p className="text-sm font-bold text-gray-900">
              {profile.course?.name || profile.branch || "Not Assigned"}
            </p>
          </div>

          {/* Semester */}
          <div className="p-4 rounded-xl bg-violet-50/50 border border-violet-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 block mb-1">
              Current Semester
            </span>
            <p className="text-sm font-bold text-gray-900">
              {profile.semester?.name || profile.yearOrSemester || "Not Assigned"}
            </p>
          </div>

          {/* Section */}
          <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block mb-1">
              Section / Batch
            </span>
            <p className="text-sm font-bold text-gray-900">
              {profile.section?.name ? `Section ${profile.section.name}` : "General / None"}
            </p>
          </div>
        </div>
      </div>

      {/* ── Editable Fields Section ── */}
      {isEditing ? (
        <form onSubmit={handleSave} className="rounded-2xl border border-indigo-200 bg-white p-6 sm:p-7 shadow-sm space-y-6">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span>✏️</span>
              <span>Edit Profile & Progression</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Update your contact details or adjust your semester and section progression.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Mobile Number */}
            <div>
              <label htmlFor="mobile" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Mobile Number
              </label>
              <input
                id="mobile"
                type="tel"
                placeholder="e.g. +91 9876543210"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none transition font-mono"
              />
              <p className="text-[11px] text-gray-400 mt-1">Used for emergency and campus notices.</p>
            </div>

            {/* Readonly Roll Number */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                University Roll Number
              </label>
              <input
                type="text"
                value={profile.rollNumber}
                disabled
                className="w-full rounded-xl border border-gray-200 bg-gray-100 px-3.5 py-2.5 text-sm font-mono text-gray-500 cursor-not-allowed"
              />
              <p className="text-[11px] text-gray-400 mt-1">Roll numbers can only be changed by an institutional admin.</p>
            </div>

            {/* Semester Progression */}
            <div>
              <label htmlFor="editSemester" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Current Semester
              </label>
              <select
                id="editSemester"
                value={selectedSemesterId}
                onChange={(e) => handleSemesterChange(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none transition"
              >
                <option value="">-- Keep Current Semester --</option>
                {initialProfile.availableSemesters.map((sem) => (
                  <option key={sem.id} value={sem.id}>
                    {sem.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Section */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="editSection" className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                  Section / Batch
                </label>
                {loadingSections && (
                  <span className="text-[11px] text-indigo-600 font-medium">Loading sections...</span>
                )}
              </div>
              <select
                id="editSection"
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                disabled={loadingSections}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none transition disabled:bg-gray-100"
              >
                <option value="">-- Select Section --</option>
                {sectionsList.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    Section {sec.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
              disabled={isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition disabled:opacity-50 flex items-center gap-2"
            >
              {isPending && <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              <span>{isPending ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      ) : (
        /* Read-Only Details Card */
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm space-y-4">
          <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span>📋</span>
              <span>Contact & Student Profile Records</span>
            </h2>
            <span className="text-xs text-gray-400">Institutional Database</span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs">
            <div>
              <dt className="text-gray-400 font-medium">Registered Gmail / Email</dt>
              <dd className="text-gray-900 font-semibold mt-0.5">{profile.email}</dd>
            </div>

            <div>
              <dt className="text-gray-400 font-medium">Mobile Phone</dt>
              <dd className="text-gray-900 font-mono font-semibold mt-0.5">
                {profile.mobileNumber || "None recorded — Click Edit to add"}
              </dd>
            </div>

            <div>
              <dt className="text-gray-400 font-medium">Account Created</dt>
              <dd className="text-gray-900 font-medium mt-0.5">
                {new Date(profile.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </dd>
            </div>

            <div>
              <dt className="text-gray-400 font-medium">Account Status</dt>
              <dd className="text-emerald-700 font-semibold mt-0.5 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Active Student
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}

