"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  StudentProfileData,
  updateStudentProfile,
  updateProfileImage,
  uploadIdCard,
} from "@/app/actions/student-profile";
import { getPublicSections } from "@/app/actions/academic-structure";
import { resolveVerificationStatus } from "@/lib/student-verification";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB limit for serverless uploads

interface StudentProfileCardProps {
  initialProfile: StudentProfileData;
}

export default function StudentProfileCard({ initialProfile }: StudentProfileCardProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfileData>(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Avatar and Dual-Side ID Card states (sourced strictly from persisted DB profile)
  const [avatarPreview, setAvatarPreview] = useState<string>(initialProfile.avatar || "");
  const [idCardFrontPreview, setIdCardFrontPreview] = useState<string>(
    initialProfile.idCardUrl || ""
  );
  const [idCardBackPreview, setIdCardBackPreview] = useState<string>(
    initialProfile.idCardBackUrl || ""
  );
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingFrontIdCard, setIsUploadingFrontIdCard] = useState(false);
  const [isUploadingBackIdCard, setIsUploadingBackIdCard] = useState(false);
  const [viewingIdCardSide, setViewingIdCardSide] = useState<"front" | "back" | null>(null);

  // Derive read-only verification status directly from server props (updated on refresh)
  const verificationStatus = resolveVerificationStatus(initialProfile);
  const isVerified = verificationStatus === "verified";
  const isBlocked = verificationStatus === "blocked";
  const isProfileLocked = isVerified || isBlocked;

  // Form states - Contact Info
  const [mobileNumber, setMobileNumber] = useState(initialProfile.mobileNumber || "");
  const [personalEmail, setPersonalEmail] = useState(initialProfile.personalEmail || "");
  const [officialEmail, setOfficialEmail] = useState(
    initialProfile.officialEmail || initialProfile.email || ""
  );

  // Form states - Personal Info
  const [dob, setDob] = useState(initialProfile.dob || "");
  const [gender, setGender] = useState(initialProfile.gender || "");
  const [bloodGroup, setBloodGroup] = useState(initialProfile.bloodGroup || "");
  const [studentId, setStudentId] = useState(
    initialProfile.studentId || initialProfile.rollNumber || ""
  );
  const [universityRollNo, setUniversityRollNo] = useState(
    initialProfile.universityRollNo || initialProfile.rollNumber || ""
  );
  const [classRollNo, setClassRollNo] = useState(initialProfile.classRollNo || "");

  // Form states - Academic Progression
  const [selectedSemesterId, setSelectedSemesterId] = useState(
    initialProfile.semester?.id || ""
  );
  const [selectedSectionId, setSelectedSectionId] = useState(
    initialProfile.section?.id || ""
  );
  const [sectionsList, setSectionsList] = useState(initialProfile.availableSections || []);
  const [loadingSections, setLoadingSections] = useState(false);

  // Feedback banner
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  // Hidden file input refs
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const idCardFrontInputRef = useRef<HTMLInputElement>(null);
  const idCardBackInputRef = useRef<HTMLInputElement>(null);

  const initials = profile.name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "S";

  // Handle avatar image selection -> immediate auto-upload to Cloudinary & MongoDB
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (isBlocked) {
      setFeedback({
        type: "error",
        message: "Your account is blocked by the administrator.",
      });
      return;
    }

    if (!file.type.startsWith("image/")) {
      setFeedback({ type: "error", message: "Please select a valid image file (PNG, JPG, WebP, or GIF)." });
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFeedback({
        type: "error",
        message: `Profile image size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the 4 MB limit.`,
      });
      return;
    }

    setFeedback(null);
    setIsUploadingAvatar(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await updateProfileImage(formData);

      if (res.success && res.url) {
        const savedUrl = res.url;
        setAvatarPreview(savedUrl);
        setProfile((prev) => ({ ...prev, avatar: savedUrl }));
        setFeedback({ type: "success", message: "Profile image updated and saved." });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Failed to upload profile image. Please try again.",
        });
      }
    } catch (err) {
      console.error("[StudentProfileCard] Avatar upload failed:", err);
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to upload profile image.",
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Handle University ID Card (Front or Back) selection -> immediate auto-upload to Cloudinary & MongoDB
  const handleIdCardChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: "front" | "back"
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const sideLabel = side === "back" ? "Back Side" : "Front Side";

    if (isBlocked) {
      setFeedback({
        type: "error",
        message: "Your account is blocked by the administrator.",
      });
      return;
    }

    if (isVerified) {
      setFeedback({
        type: "error",
        message: "ID card cannot be modified after verification.",
      });
      return;
    }

    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!file.type.startsWith("image/") && !isPdf) {
      setFeedback({
        type: "error",
        message: `Please select a valid image (PNG, JPG, WebP) or PDF document for your ID card (${sideLabel}).`,
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFeedback({
        type: "error",
        message: `University ID card (${sideLabel}) size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the 4 MB limit.`,
      });
      return;
    }

    setFeedback(null);
    if (side === "back") {
      setIsUploadingBackIdCard(true);
    } else {
      setIsUploadingFrontIdCard(true);
    }

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("side", side);
      const res = await uploadIdCard(formData);

      if (res.success && res.url) {
        const savedUrl = res.url;
        if (side === "back") {
          setIdCardBackPreview(savedUrl);
          setProfile((prev) => ({ ...prev, idCardBackUrl: savedUrl }));
        } else {
          setIdCardFrontPreview(savedUrl);
          setProfile((prev) => ({ ...prev, idCardUrl: savedUrl }));
        }
        setFeedback({
          type: "success",
          message: `University ID card (${sideLabel}) uploaded and saved for administrator verification.`,
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: res.error || `Failed to upload University ID card (${sideLabel}). Please try again.`,
        });
      }
    } catch (err) {
      console.error(`[StudentProfileCard] ID card (${side}) upload failed:`, err);
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : `Failed to upload University ID card (${sideLabel}).`,
      });
    } finally {
      if (side === "back") {
        setIsUploadingBackIdCard(false);
      } else {
        setIsUploadingFrontIdCard(false);
      }
    }
  };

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

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isBlocked) {
      setFeedback({
        type: "error",
        message: "Your account is blocked by the administrator.",
      });
      return;
    }

    if (isVerified) {
      setFeedback({
        type: "error",
        message: "Verified profile details are locked. Please contact an administrator to make changes.",
      });
      return;
    }
    setFeedback(null);

    startTransition(async () => {
      const formData = new FormData();
      formData.append("mobileNumber", mobileNumber.trim());
      formData.append("personalEmail", personalEmail.trim());
      formData.append("officialEmail", officialEmail.trim());
      formData.append("dob", dob.trim());
      formData.append("gender", gender.trim());
      formData.append("bloodGroup", bloodGroup.trim());
      formData.append("studentId", studentId.trim());
      formData.append("universityRollNo", universityRollNo.trim());
      formData.append("classRollNo", classRollNo.trim());
      if (selectedSemesterId) formData.append("semesterId", selectedSemesterId);
      if (selectedSectionId) formData.append("sectionId", selectedSectionId);

      const res = await updateStudentProfile(formData);

      if (res.success) {
        setFeedback({ type: "success", message: res.message });
        setIsEditing(false);

        const updatedSem = initialProfile.availableSemesters.find((s) => s.id === selectedSemesterId);
        const updatedSec = sectionsList.find((s) => s.id === selectedSectionId);

        setProfile((prev) => ({
          ...prev,
          avatar: res.avatar || prev.avatar,
          idCardUrl: res.idCardUrl || prev.idCardUrl,
          mobileNumber: mobileNumber.trim(),
          personalEmail: personalEmail.trim(),
          officialEmail: officialEmail.trim(),
          dob: dob.trim(),
          gender: gender.trim(),
          bloodGroup: bloodGroup.trim(),
          studentId: studentId.trim(),
          universityRollNo: universityRollNo.trim(),
          rollNumber: universityRollNo.trim() || prev.rollNumber,
          classRollNo: classRollNo.trim(),
          semester: updatedSem ? { id: updatedSem.id, name: updatedSem.name } : prev.semester,
          section: updatedSec ? { id: updatedSec.id, name: updatedSec.name } : prev.section,
        }));
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.message });
      }
    });
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setAvatarPreview(profile.avatar || "");
    setIdCardFrontPreview(profile.idCardUrl || "");
    setIdCardBackPreview(profile.idCardBackUrl || "");
    setMobileNumber(profile.mobileNumber || "");
    setPersonalEmail(profile.personalEmail || "");
    setOfficialEmail(profile.officialEmail || profile.email || "");
    setDob(profile.dob || "");
    setGender(profile.gender || "");
    setBloodGroup(profile.bloodGroup || "");
    setStudentId(profile.studentId || profile.rollNumber || "");
    setUniversityRollNo(profile.universityRollNo || profile.rollNumber || "");
    setClassRollNo(profile.classRollNo || "");
    setSelectedSemesterId(profile.semester?.id || "");
    setSelectedSectionId(profile.section?.id || "");
    setFeedback(null);
  };

  const activeIdCardUrl =
    viewingIdCardSide === "front"
      ? idCardFrontPreview
      : viewingIdCardSide === "back"
      ? idCardBackPreview
      : "";
  const isIdCardPdf =
    activeIdCardUrl.toLowerCase().includes(".pdf") ||
    activeIdCardUrl.includes("/raw/upload/");

  return (
    <div className="space-y-6">
      {/* ── Blocked Account Alert Banner ── */}
      {isBlocked && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 shadow-xs flex items-start gap-3"
        >
          <svg className="w-5 h-5 text-red-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
          </svg>
          <div>
            <p className="text-sm font-bold text-red-900">Account Blocked</p>
            <p className="text-xs text-red-800 mt-0.5">
              Your account has been blocked by the administrator. Please contact college administration. Profile editing and uploads are disabled.
            </p>
          </div>
        </div>
      )}

      {/* ── Feedback Banner ── */}
      {feedback && (
        <div
          role="alert"
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border transition-all duration-200 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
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
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline hover:opacity-75 font-semibold ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── Hidden File Inputs for Avatar & Dual-Side ID Card ── */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={isUploadingAvatar || isBlocked}
        onChange={handleAvatarChange}
      />
      <input
        ref={idCardFrontInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        disabled={isUploadingFrontIdCard || isBlocked}
        onChange={(e) => handleIdCardChange(e, "front")}
      />
      <input
        ref={idCardBackInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        disabled={isUploadingBackIdCard || isBlocked}
        onChange={(e) => handleIdCardChange(e, "back")}
      />

      {/* ── 1. Top Header Section (Profile Header) ── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left w-full lg:w-auto">
            
            {/* Profile Avatar with Change Image Overlay */}
            <div className="relative group shrink-0">
              <div className="relative h-28 w-28 rounded-2xl overflow-hidden ring-4 ring-red-50 shadow-md bg-gray-100">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt={profile.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-tr from-neutral-900 via-neutral-800 to-[#c01026] text-white font-extrabold text-3xl flex items-center justify-center">
                    {initials}
                  </div>
                )}

                {/* Change Profile Image / Uploading Overlay (Disabled when blocked) */}
                {!isBlocked && (
                  <button
                    type="button"
                    disabled={isUploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    className={`absolute inset-0 bg-black/60 text-white flex flex-col items-center justify-center transition-opacity duration-200 focus:outline-none ${
                      isUploadingAvatar
                        ? "opacity-100 cursor-wait"
                        : "opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                    }`}
                    title="Change Profile Image"
                  >
                    {isUploadingAvatar ? (
                      <>
                        <div className="h-6 w-6 mb-1.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span className="text-[11px] font-semibold text-white px-2">Uploading...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-6 h-6 mb-1 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                        </svg>
                        <span className="text-[11px] font-semibold text-white px-2">Change Photo</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Mobile quick button indicator */}
              {!isBlocked && (
                <button
                  type="button"
                  disabled={isUploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="sm:hidden absolute -bottom-1.5 -right-1.5 h-8 w-8 rounded-full bg-[#c01026] text-white flex items-center justify-center shadow-md border-2 border-white disabled:opacity-60"
                  title="Change Photo"
                  aria-label="Change Photo"
                >
                  {isUploadingAvatar ? (
                    <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                    </svg>
                  )}
                </button>
              )}
            </div>

            {/* Core Identity Info */}
            <div className="space-y-2 flex-1">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                  {profile.name}
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">{profile.officialEmail || profile.email}</p>
              </div>

              {/* Status & Identity Badges */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                {/* Roll Number Badge */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-neutral-100 text-neutral-800 border border-neutral-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c01026]" />
                  Roll: {profile.universityRollNo || profile.rollNumber || "Pending"}
                </span>

                {/* Verification Status Badge (Strictly read-only for students) */}
                {verificationStatus === "verified" ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    Verified
                  </span>
                ) : verificationStatus === "blocked" ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                    Blocked
                  </span>
                ) : (
                  <div className="relative group inline-flex items-center">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 cursor-help">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                      Unverified
                      <svg className="w-3.5 h-3.5 text-amber-500 ml-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                      </svg>
                    </span>

                    {/* Tooltip on Hover */}
                    <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-30 w-72 p-2.5 bg-gray-900 text-white text-[11px] rounded-xl shadow-xl leading-relaxed">
                      Only an admin can verify your account after reviewing your uploaded ID card.
                      <div className="absolute top-full left-6 -mt-1 border-4 border-transparent border-t-gray-900" />
                    </div>
                  </div>
                )}

                {/* Mobile Badge */}
                {profile.mobileNumber && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-mono text-gray-600 bg-gray-100">
                    📱 {profile.mobileNumber}
                  </span>
                )}
              </div>

              {/* Note on Verification */}
              {verificationStatus === "unverified" && (
                <p className="text-[11px] text-amber-700/90 font-medium pt-0.5">
                  ⚠️ Note: Only an admin can verify your account after reviewing your uploaded ID card.
                </p>
              )}
              {isVerified && (
                <p className="text-[11px] text-emerald-700/90 font-medium pt-0.5">
                  🔒 Verified profile details are locked to protect identity integrity. Contact the college admin to request any updates.
                </p>
              )}
            </div>
          </div>

          {/* Action Area: Edit Profile button & ID Card Upload Area */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-center lg:items-end gap-3 w-full lg:w-auto shrink-0">
            {isProfileLocked ? (
              isVerified && (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-xs">
                  <svg className="w-3.5 h-3.5 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                  <span>Verified · Details Locked</span>
                </div>
              )
            ) : !isEditing ? (
              <button
                type="button"
                disabled={isProfileLocked}
                onClick={() => setIsEditing(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c01026] hover:bg-[#a00d20] text-white font-semibold text-xs shadow-sm shadow-red-950/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Edit Profile"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                </svg>
                <span>Edit Profile</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={cancelEdit}
                  disabled={isPending}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSave()}
                  disabled={isPending || isProfileLocked}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#c01026] hover:bg-[#a00d20] text-white font-bold text-xs shadow-md shadow-red-950/20 transition disabled:opacity-50"
                >
                  {isPending && <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            )}

            {/* Dual-Side University ID Card Upload / Management Box */}
            <div className="w-full lg:w-[420px] p-4 rounded-xl border border-gray-200 bg-gray-50/70 text-left space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" />
                  </svg>
                  University ID Card
                </span>
                {idCardFrontPreview && idCardBackPreview ? (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    2/2 UPLOADED
                  </span>
                ) : idCardFrontPreview || idCardBackPreview ? (
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                    1/2 UPLOADED ({idCardFrontPreview ? "Back Pending" : "Front Pending"})
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold text-gray-500 bg-gray-200/80 px-2 py-0.5 rounded">
                    NOT UPLOADED
                  </span>
                )}
              </div>

              <p className="text-[11px] text-gray-600 leading-relaxed">
                {isVerified
                  ? "ID Card locked after verification. You can preview both uploaded sides below."
                  : "Please upload both sides (Front & Back) of your University ID Card. The back side barcode is required for admin verification."}
              </p>

              {/* 2 Separate Upload Slots (Side-by-side on desktop, stacked on mobile) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                {[
                  {
                    side: "front" as const,
                    title: "Front Side",
                    subtitle: "Photo & Student Info",
                    url: idCardFrontPreview,
                    isUploading: isUploadingFrontIdCard,
                    inputRef: idCardFrontInputRef,
                    viewLabel: "View Front",
                  },
                  {
                    side: "back" as const,
                    title: "Back Side",
                    subtitle: "Barcode & Details",
                    url: idCardBackPreview,
                    isUploading: isUploadingBackIdCard,
                    inputRef: idCardBackInputRef,
                    viewLabel: "View Back",
                  },
                ].map((slot) => (
                  <div
                    key={slot.side}
                    className="rounded-lg border border-gray-200 bg-white p-2.5 space-y-2 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <p className="text-[11px] font-bold text-gray-900">{slot.title}</p>
                        <p className="text-[10px] text-gray-500">{slot.subtitle}</p>
                      </div>
                      <span
                        className={`h-2 w-2 rounded-full mt-1 shrink-0 ${
                          slot.url ? "bg-emerald-500" : "bg-gray-300"
                        }`}
                        title={slot.url ? "Uploaded" : "Pending"}
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isProfileLocked && (
                        <button
                          type="button"
                          disabled={slot.isUploading || isProfileLocked}
                          onClick={() => slot.inputRef.current?.click()}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md bg-gray-50 hover:bg-gray-100 text-gray-700 font-semibold text-[11px] border border-gray-300 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {slot.isUploading ? (
                            <>
                              <div className="h-3 w-3 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <svg className="w-3 h-3 text-gray-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                              </svg>
                              <span>{slot.url ? "Replace" : "Upload"}</span>
                            </>
                          )}
                        </button>
                      )}

                      {slot.url ? (
                        <button
                          type="button"
                          disabled={slot.isUploading}
                          onClick={() => setViewingIdCardSide(slot.side)}
                          className={`${isProfileLocked ? "flex-1 inline-flex items-center justify-center" : "shrink-0"} px-2 py-1.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[11px] border border-indigo-200/70 transition`}
                          title={slot.viewLabel}
                        >
                          {slot.viewLabel}
                        </button>
                      ) : (
                        isProfileLocked && (
                          <span className="flex-1 text-center px-2 py-1.5 rounded-md bg-gray-50 text-gray-400 font-medium text-[11px] border border-gray-200">
                            Not Uploaded (Locked)
                          </span>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── ID Card Preview Modal (Front or Back) ── */}
      {viewingIdCardSide && activeIdCardUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setViewingIdCardSide(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-base">
                University ID Card —{" "}
                {viewingIdCardSide === "back" ? "Back Side (Barcode)" : "Front Side"}
              </h3>
              <button
                type="button"
                onClick={() => setViewingIdCardSide(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>
            <div className="max-h-[65vh] overflow-auto rounded-xl border border-gray-200 flex items-center justify-center bg-gray-50 p-2">
              {isIdCardPdf ? (
                <iframe
                  src={activeIdCardUrl}
                  title={`University ID Card (${viewingIdCardSide}) PDF`}
                  className="w-full h-[60vh] rounded-lg bg-white"
                />
              ) : (
                <img
                  src={activeIdCardUrl}
                  alt={`University ID Card (${viewingIdCardSide})`}
                  className="max-h-full max-w-full object-contain rounded-lg shadow-xs"
                />
              )}
            </div>
            <div className="flex items-center justify-between gap-3 pt-2">
              <a
                href={activeIdCardUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition"
              >
                <span>Open in New Tab</span>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </a>
              <button
                type="button"
                onClick={() => setViewingIdCardSide(null)}
                className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800 transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 2. Academic Structure Hierarchy Grid (UNCHANGED SECTION) ── */}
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

      {/* ── 3. New "Personal Information" Section ── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm space-y-4">
        <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span>👤</span>
              <span>Personal Information</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">Demographic details and student identity numbers.</p>
          </div>
          <span className="text-xs text-gray-400">Student Identity Records</span>
        </div>

        {isEditing ? (
          /* Editable Inputs for Personal Info */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-1">
            {/* Date of Birth */}
            <div>
              <label htmlFor="dob" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Date of Birth
              </label>
              <input
                id="dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition"
              />
            </div>

            {/* Gender */}
            <div>
              <label htmlFor="gender" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Gender
              </label>
              <select
                id="gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition"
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
              <label htmlFor="bloodGroup" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Blood Group
              </label>
              <select
                id="bloodGroup"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition font-semibold"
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

            {/* Student ID (Filled during onboarding) */}
            <div>
              <label htmlFor="studentId" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Student ID
              </label>
              <input
                id="studentId"
                type="text"
                placeholder="e.g. STU-2023-8942"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 font-mono focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition uppercase"
              />
              <p className="text-[11px] text-gray-400 mt-1">Student identifier registered during onboarding.</p>
            </div>

            {/* University Roll No */}
            <div>
              <label htmlFor="universityRollNo" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                University Roll No
              </label>
              <input
                id="universityRollNo"
                type="text"
                placeholder="e.g. GEHU2300123"
                value={universityRollNo}
                onChange={(e) => setUniversityRollNo(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 font-mono font-bold focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition uppercase"
              />
              <p className="text-[11px] text-gray-400 mt-1">Main roll number mapped to college records.</p>
            </div>

            {/* Class Roll No */}
            <div>
              <label htmlFor="classRollNo" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Class Roll No
              </label>
              <input
                id="classRollNo"
                type="text"
                placeholder="e.g. 42"
                value={classRollNo}
                onChange={(e) => setClassRollNo(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 font-mono focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition"
              />
              <p className="text-[11px] text-gray-400 mt-1">Classroom section roll number.</p>
            </div>
          </div>
        ) : (
          /* Read-Only Display for Personal Info */
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-xs pt-1">
            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Date of Birth</dt>
              <dd className="text-gray-900 font-semibold mt-1 text-sm">
                {profile.dob ? (
                  new Date(profile.dob).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                ) : (
                  <span className="text-gray-400 font-normal italic">Not Provided</span>
                )}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Gender</dt>
              <dd className="text-gray-900 font-semibold mt-1 text-sm">
                {profile.gender || <span className="text-gray-400 font-normal italic">Not Specified</span>}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Blood Group</dt>
              <dd className="text-gray-900 font-bold mt-1 text-sm">
                {profile.bloodGroup ? (
                  <span className="inline-block px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                    {profile.bloodGroup}
                  </span>
                ) : (
                  <span className="text-gray-400 font-normal italic">Not Specified</span>
                )}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Student ID</dt>
              <dd className="text-gray-900 font-mono font-bold mt-1 text-sm">
                {profile.studentId || profile.rollNumber || (
                  <span className="text-gray-400 font-normal italic">Not Assigned</span>
                )}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">University Roll No</dt>
              <dd className="text-gray-900 font-mono font-bold mt-1 text-sm">
                {profile.universityRollNo || profile.rollNumber || (
                  <span className="text-gray-400 font-normal italic">Not Assigned</span>
                )}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Class Roll No</dt>
              <dd className="text-gray-900 font-mono font-semibold mt-1 text-sm">
                {profile.classRollNo || <span className="text-gray-400 font-normal italic">Not Assigned</span>}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {/* ── 4. Updated "Contact & Student Profile Records" Section ── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm space-y-4">
        <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span>📋</span>
              <span>Contact & Student Profile Records</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">Contact coordinates and official institutional records.</p>
          </div>
          <span className="text-xs text-gray-400">Institutional Database</span>
        </div>

        {isEditing ? (
          /* Editable Inputs for Contact Records */
          <div className="space-y-6 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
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
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition font-mono"
                />
                <p className="text-[11px] text-gray-400 mt-1">Primary phone for campus alerts.</p>
              </div>

              {/* Personal Email */}
              <div>
                <label htmlFor="personalEmail" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Personal Email
                </label>
                <input
                  id="personalEmail"
                  type="email"
                  placeholder="e.g. personal@gmail.com"
                  value={personalEmail}
                  onChange={(e) => setPersonalEmail(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition"
                />
                <p className="text-[11px] text-gray-400 mt-1">Secondary contact & recovery email.</p>
              </div>

              {/* Official Email */}
              <div>
                <label htmlFor="officialEmail" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Official Email
                </label>
                <input
                  id="officialEmail"
                  type="email"
                  placeholder="e.g. student@gehu.ac.in"
                  value={officialEmail}
                  onChange={(e) => setOfficialEmail(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition font-semibold"
                />
                <p className="text-[11px] text-gray-400 mt-1">University-issued student email.</p>
              </div>
            </div>

            {/* Semester Progression in Edit Mode */}
            <div className="pt-2 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="editSemester" className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Current Semester Progression
                </label>
                <select
                  id="editSemester"
                  value={selectedSemesterId}
                  onChange={(e) => handleSemesterChange(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition"
                >
                  <option value="">-- Keep Current Semester --</option>
                  {initialProfile.availableSemesters.map((sem) => (
                    <option key={sem.id} value={sem.id}>
                      {sem.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="editSection" className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                    Section / Batch
                  </label>
                  {loadingSections && (
                    <span className="text-[11px] text-[#c01026] font-medium">Loading sections...</span>
                  )}
                </div>
                <select
                  id="editSection"
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  disabled={loadingSections}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition disabled:bg-gray-100"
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

            {/* Save Buttons at Bottom of Form */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={cancelEdit}
                disabled={isPending}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSave()}
                disabled={isPending}
                className="px-5 py-2.5 rounded-xl bg-[#c01026] hover:bg-[#a00d20] text-white text-xs font-bold shadow-md shadow-red-950/20 transition disabled:opacity-50 flex items-center gap-2"
              >
                {isPending && <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                <span>Save All Changes</span>
              </button>
            </div>
          </div>
        ) : (
          /* Read-Only Display for Contact Records */
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-xs pt-1">
            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Mobile Phone</dt>
              <dd className="text-gray-900 font-mono font-semibold mt-1 text-sm">
                {profile.mobileNumber || <span className="text-gray-400 font-normal italic">None recorded</span>}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Personal Email</dt>
              <dd className="text-gray-900 font-medium mt-1 text-sm truncate" title={profile.personalEmail}>
                {profile.personalEmail || <span className="text-gray-400 font-normal italic">None recorded</span>}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Official University Email</dt>
              <dd className="text-gray-900 font-semibold mt-1 text-sm truncate" title={profile.officialEmail || profile.email}>
                {profile.officialEmail || profile.email}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Account Created</dt>
              <dd className="text-gray-900 font-medium mt-1 text-sm">
                {new Date(profile.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Verification Status</dt>
              <dd className="mt-1 text-sm flex items-center gap-1.5">
                {verificationStatus === "verified" ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Verified Student
                  </span>
                ) : verificationStatus === "blocked" ? (
                  <span className="text-red-700 font-bold flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-red-600" />
                    Blocked
                  </span>
                ) : (
                  <span className="text-amber-700 font-semibold flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                    Unverified (Pending Admin Review)
                  </span>
                )}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50/80 border border-gray-100">
              <dt className="text-gray-400 font-medium">Account Status</dt>
              <dd
                className={`font-semibold mt-1 text-sm flex items-center gap-1.5 ${
                  isBlocked ? "text-red-700" : "text-emerald-700"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isBlocked ? "bg-red-600" : "bg-emerald-500"
                  }`}
                />
                {isBlocked ? "Blocked by Administrator" : "Active Student Account"}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </div>
  );
}
