"use client";

import { useState, useTransition } from "react";
import ToastContainer, { ToastMessage } from "@/components/admin/Toast";
import {
  saveTimetable,
  deleteTimetable,
  AdminTimetableItem,
  ClassInput,
} from "@/app/actions/admin-timetable";
import { DayOfWeek, DAYS_OF_WEEK } from "@/types/timetable";

interface TimetableManagerProps {
  initialTimetables: AdminTimetableItem[];
  suggestedCohorts: string[];
}

// Preset college class periods for quick schedule creation
const DEFAULT_PERIODS = [
  { start: "09:00 AM", end: "09:55 AM" },
  { start: "10:00 AM", end: "10:55 AM" },
  { start: "11:00 AM", end: "11:55 AM" },
  { start: "12:00 PM", end: "12:55 PM" },
  { start: "01:45 PM", end: "02:40 PM" },
  { start: "02:45 PM", end: "03:40 PM" },
];

export default function TimetableManager({
  initialTimetables,
  suggestedCohorts,
}: TimetableManagerProps) {
  const [timetables, setTimetables] = useState<AdminTimetableItem[]>(initialTimetables);
  const [isPending, startTransition] = useTransition();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cohort, setCohort] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>("Monday");
  const [classes, setClasses] = useState<ClassInput[]>([
    {
      subjectName: "",
      subjectCode: "",
      facultyName: "",
      roomNumber: "",
      startTime: "09:00 AM",
      endTime: "09:55 AM",
    },
  ]);

  // Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDay, setFilterDay] = useState<string>("All");

  const addToast = (message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const resetForm = () => {
    setEditingId(null);
    setCohort("");
    setDayOfWeek("Monday");
    setClasses([
      {
        subjectName: "",
        subjectCode: "",
        facultyName: "",
        roomNumber: "",
        startTime: "09:00 AM",
        endTime: "09:55 AM",
      },
    ]);
  };

  const handleEdit = (item: AdminTimetableItem) => {
    setEditingId(item.id);
    setCohort(item.cohort);
    setDayOfWeek(item.dayOfWeek);
    setClasses(
      item.classes.map((c) => ({
        subjectName: c.subjectName,
        subjectCode: c.subjectCode,
        facultyName: c.facultyName,
        roomNumber: c.roomNumber,
        startTime: c.startTime,
        endTime: c.endTime,
      }))
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
    addToast(`Loaded schedule for ${item.cohort} (${item.dayOfWeek}) into editor`, "info");
  };

  // Add row
  const addClassRow = () => {
    const nextPeriodIndex = classes.length < DEFAULT_PERIODS.length ? classes.length : 0;
    const defaultTime = DEFAULT_PERIODS[nextPeriodIndex] || {
      start: "09:00 AM",
      end: "09:55 AM",
    };

    setClasses((prev) => [
      ...prev,
      {
        subjectName: "",
        subjectCode: "",
        facultyName: "",
        roomNumber: "",
        startTime: defaultTime.start,
        endTime: defaultTime.end,
      },
    ]);
  };

  // Remove row
  const removeClassRow = (index: number) => {
    if (classes.length === 1) {
      addToast("A schedule must have at least one class period.", "error");
      return;
    }
    setClasses((prev) => prev.filter((_, i) => i !== index));
  };

  // Update specific row field
  const updateClassRow = (index: number, field: keyof ClassInput, value: string) => {
    setClasses((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!cohort.trim()) {
      addToast("Please enter or select a Cohort (e.g., CSE Sem 5 Section A).", "error");
      return;
    }

    if (classes.length === 0) {
      addToast("Please add at least one class to the schedule.", "error");
      return;
    }

    for (let i = 0; i < classes.length; i++) {
      const c = classes[i];
      if (!c.subjectName.trim() || !c.subjectCode.trim() || !c.facultyName.trim() || !c.roomNumber.trim()) {
        addToast(`Please fill in all details for Class #${i + 1}.`, "error");
        return;
      }
    }

    startTransition(async () => {
      const res = await saveTimetable({
        id: editingId || undefined,
        cohort: cohort.trim(),
        dayOfWeek,
        classes,
      });

      if (res.success && res.timetable) {
        const saved = res.timetable;
        setTimetables((prev) => {
          const index = prev.findIndex((t) => t.id === saved.id);
          if (index >= 0) {
            const next = [...prev];
            next[index] = saved;
            return next;
          }
          // Also replace if same cohort and day existed
          const duplicateIdx = prev.findIndex(
            (t) => t.cohort.toLowerCase() === saved.cohort.toLowerCase() && t.dayOfWeek === saved.dayOfWeek
          );
          if (duplicateIdx >= 0) {
            const next = [...prev];
            next[duplicateIdx] = saved;
            return next;
          }
          return [saved, ...prev];
        });
        addToast(res.message, "success");
        resetForm();
      } else {
        addToast(res.message || "Failed to save timetable", "error");
      }
    });
  };

  // Delete Handler
  const handleDelete = (id: string, cohortName: string, day: string) => {
    if (!confirm(`Are you sure you want to delete the ${day} timetable for "${cohortName}"?`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteTimetable(id);
      if (res.success) {
        setTimetables((prev) => prev.filter((t) => t.id !== id));
        addToast(res.message, "success");
        if (editingId === id) {
          resetForm();
        }
      } else {
        addToast(res.message, "error");
      }
    });
  };

  // Filtered timetables
  const filteredTimetables = timetables.filter((item) => {
    const matchesDay = filterDay === "All" || item.dayOfWeek === filterDay;
    const matchesSearch =
      searchQuery === "" ||
      item.cohort.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.classes.some(
        (c) =>
          c.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.subjectCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.facultyName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    return matchesDay && matchesSearch;
  });

  // Calculate high-level stats
  const totalClasses = timetables.reduce((acc, t) => acc + t.classes.length, 0);
  const uniqueCohorts = new Set(timetables.map((t) => t.cohort.toLowerCase())).size;

  return (
    <div className="space-y-8">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* ── Summary Stats Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Daily Schedules</p>
              <p className="text-xl font-extrabold text-gray-900">{timetables.length}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Covered Cohorts</p>
              <p className="text-xl font-extrabold text-gray-900">{uniqueCohorts}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Scheduled Lecture Slots</p>
              <p className="text-xl font-extrabold text-gray-900">{totalClasses}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Timetable Editor Form ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 bg-gray-50/70 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-indigo-600 animate-pulse" />
            <h2 className="font-bold text-gray-900 text-base">
              {editingId ? "Edit Timetable Schedule" : "Create New Timetable Schedule"}
            </h2>
          </div>
          {editingId && (
            <button
              onClick={resetForm}
              className="text-xs font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-200 px-3 py-1.5 rounded-lg shadow-xs hover:bg-gray-50 transition"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Cohort & Weekday row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                Target Cohort / Section <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={cohort}
                onChange={(e) => setCohort(e.target.value)}
                placeholder="e.g., CSE Sem 5 Section A or Computer Science"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
              />
              {suggestedCohorts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                  <span className="text-[11px] text-gray-400 font-medium">Suggestions:</span>
                  {suggestedCohorts.slice(0, 6).map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setCohort(c)}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-gray-100 hover:bg-indigo-50 hover:text-indigo-600 text-gray-600 border border-gray-200 transition"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                Day of the Week <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {DAYS_OF_WEEK.map((day) => (
                  <button
                    type="button"
                    key={day}
                    onClick={() => setDayOfWeek(day)}
                    className={`py-2 px-1 text-center rounded-xl text-xs font-semibold border transition ${
                      dayOfWeek === day
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-200"
                        : "bg-white text-gray-700 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30"
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-gray-500">
                Schedules apply to {dayOfWeek}s for all enrolled students in this cohort.
              </p>
            </div>
          </div>

          {/* Dynamic Classes List */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Daily Classes & Lecture Periods ({classes.length})
                </h3>
                <p className="text-xs text-gray-500">
                  Configure the sequential timetable periods for this day.
                </p>
              </div>

              <button
                type="button"
                onClick={addClassRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition shadow-xs"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Add Class Period
              </button>
            </div>

            <div className="space-y-3">
              {classes.map((cls, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 space-y-3 hover:border-indigo-200 hover:bg-indigo-50/10 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700">
                      Period #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeClassRow(idx)}
                      disabled={classes.length <= 1}
                      className="text-xs text-red-500 hover:text-red-700 font-semibold p-1 disabled:opacity-30 disabled:pointer-events-none transition"
                      title="Remove period"
                    >
                      Delete Row &times;
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
                    {/* Subject Name */}
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                        Subject Name
                      </label>
                      <input
                        type="text"
                        value={cls.subjectName}
                        onChange={(e) => updateClassRow(idx, "subjectName", e.target.value)}
                        placeholder="e.g. Operating Systems"
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                      />
                    </div>

                    {/* Subject Code */}
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                        Subject Code
                      </label>
                      <input
                        type="text"
                        value={cls.subjectCode}
                        onChange={(e) => updateClassRow(idx, "subjectCode", e.target.value.toUpperCase())}
                        placeholder="e.g. CS-501"
                        className="w-full px-3 py-1.5 text-xs font-mono uppercase rounded-lg border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                      />
                    </div>

                    {/* Faculty */}
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                        Faculty Name
                      </label>
                      <input
                        type="text"
                        value={cls.facultyName}
                        onChange={(e) => updateClassRow(idx, "facultyName", e.target.value)}
                        placeholder="e.g. Dr. A. Sharma"
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                      />
                    </div>

                    {/* Room */}
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                        Room / Lab
                      </label>
                      <input
                        type="text"
                        value={cls.roomNumber}
                        onChange={(e) => updateClassRow(idx, "roomNumber", e.target.value)}
                        placeholder="e.g. LH-302"
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                      />
                    </div>

                    {/* Time Slot (Start & End) */}
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                        Time Slot
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={cls.startTime}
                          onChange={(e) => updateClassRow(idx, "startTime", e.target.value)}
                          placeholder="09:00 AM"
                          className="w-1/2 px-2 py-1.5 text-[11px] rounded-lg border border-gray-300 bg-white text-center focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                        />
                        <span className="text-gray-400 text-xs">-</span>
                        <input
                          type="text"
                          value={cls.endTime}
                          onChange={(e) => updateClassRow(idx, "endTime", e.target.value)}
                          placeholder="09:55 AM"
                          className="w-1/2 px-2 py-1.5 text-[11px] rounded-lg border border-gray-300 bg-white text-center focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 disabled:opacity-50 transition flex items-center gap-2"
            >
              {isPending && (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {editingId ? "Update Timetable Schedule" : "Publish Timetable Schedule"}
            </button>
          </div>
        </form>
      </div>

      {/* ── Categorized Timetables View & Explorer ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">Configured Timetable Schedules</h2>
              <p className="text-xs text-gray-500">
                Browse, search, edit, and organize scheduled periods by cohort and weekday.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cohort, subject, faculty..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
              <svg
                className="w-4 h-4 text-gray-400 absolute left-3 top-2.5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                />
              </svg>
            </div>
          </div>

          {/* Weekday Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {["All", ...DAYS_OF_WEEK].map((d) => (
              <button
                key={d}
                onClick={() => setFilterDay(d)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 transition ${
                  filterDay === d
                    ? "bg-gray-900 text-white shadow-xs"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Timetables Grid / List */}
        <div className="divide-y divide-gray-100">
          {filteredTimetables.length > 0 ? (
            filteredTimetables.map((item) => (
              <div key={item.id} className="p-6 hover:bg-gray-50/50 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {item.dayOfWeek}
                    </span>
                    <h3 className="font-bold text-gray-900 text-base">{item.cohort}</h3>
                    <span className="text-xs font-medium text-gray-400">
                      • {item.classes.length} {item.classes.length === 1 ? "Period" : "Periods"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleEdit(item)}
                      className="px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 rounded-lg border border-indigo-200 transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(item.id, item.cohort, item.dayOfWeek)}
                      className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Class Periods Timeline */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {item.classes.map((cls, cIdx) => (
                    <div
                      key={cls.id || cIdx}
                      className="rounded-xl border border-gray-200/80 bg-white p-3.5 shadow-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded text-[11px]">
                            {cls.subjectCode}
                          </span>
                          <span className="text-gray-500 font-semibold text-[11px] bg-gray-100 px-2 py-0.5 rounded">
                            {cls.roomNumber}
                          </span>
                        </div>
                        <h4 className="font-bold text-gray-900 text-sm leading-snug">
                          {cls.subjectName}
                        </h4>
                        <p className="text-xs text-gray-500 mt-0.5">Faculty: {cls.facultyName}</p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600 font-medium">
                        <span className="flex items-center gap-1">
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {cls.startTime} - {cls.endTime}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-gray-400">
                          P#{cIdx + 1}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                </svg>
              </div>
              <h3 className="font-bold text-gray-900 text-sm">No Timetables Found</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                {searchQuery || filterDay !== "All"
                  ? "No timetables match your current filters. Try resetting the search or day filter."
                  : "No daily class schedules have been published yet. Use the editor above to add your first timetable."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
