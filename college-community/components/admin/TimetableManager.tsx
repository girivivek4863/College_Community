"use client";

import { useState, useTransition, useCallback, useEffect } from "react";
import ToastContainer, { ToastMessage } from "@/components/admin/Toast";
import { getTodayISTDate, normalizeOverrideDate } from "@/lib/date";
import {
  saveWeeklyTimetable,
  deleteWeeklyTimetable,
  saveOverride,
  deleteOverride,
  SaveWeeklyTimetableInput,
  SaveOverrideInput,
} from "@/app/actions/admin-timetable";
import type {
  AdminWeeklyTimetableItem,
  AdminOverrideItem,
  CohortOption,
  DayTimeSlotsMap,
  ITimeSlot,
  IWeeklyClassEntry,
  WeeklyScheduleMap,
  OverrideScopeType,
  OverrideType,
  OverrideClassEntry,
} from "@/types/timetable";
import { DEFAULT_TIME_SLOTS } from "@/types/timetable";

// ─── Types ────────────────────────────────────────────────────────────────────

type ActiveTab = "weekly" | "overrides";
type Weekday = "monday" | "tuesday" | "wednesday" | "thursday" | "friday";
const WEEKDAYS: Weekday[] = ["monday", "tuesday", "wednesday", "thursday", "friday"];
const WEEKDAY_LABELS: Record<Weekday, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
};

// ─── Empty Day Schedule ───────────────────────────────────────────────────────

function emptyDayClasses(slots: ITimeSlot[]): (IWeeklyClassEntry | null)[] {
  return slots.map((slot, idx) => null);
}

function normalizeDaySlots(slots?: ITimeSlot[]): ITimeSlot[] {
  const source = Array.isArray(slots) ? slots : [];
  const totalCount = Math.max(source.length, DEFAULT_TIME_SLOTS.length);
  const result: ITimeSlot[] = [];
  for (let i = 0; i < totalCount; i++) {
    const defaultSlot = DEFAULT_TIME_SLOTS[i] || { startTime: "00:00", endTime: "00:00" };
    const curr = source[i];
    result.push({
      startTime: (curr?.startTime && typeof curr.startTime === "string" && curr.startTime.trim())
        ? curr.startTime.trim()
        : defaultSlot.startTime,
      endTime: (curr?.endTime && typeof curr.endTime === "string" && curr.endTime.trim())
        ? curr.endTime.trim()
        : defaultSlot.endTime,
    });
  }
  return result;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface TimetableManagerProps {
  initialWeeklyTimetables: AdminWeeklyTimetableItem[];
  initialOverrides: AdminOverrideItem[];
  cohortOptions: CohortOption[];
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TimetableManager({
  initialWeeklyTimetables,
  initialOverrides,
  cohortOptions,
}: TimetableManagerProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("weekly");
  const [weeklyTimetables, setWeeklyTimetables] = useState<AdminWeeklyTimetableItem[]>(initialWeeklyTimetables);
  const [overrides, setOverrides] = useState<AdminOverrideItem[]>(initialOverrides);
  const [isPending, startTransition] = useTransition();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };
  const removeToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* ── Stats Row ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Weekly Schedules" value={weeklyTimetables.length} color="indigo" icon="calendar" />
        <StatCard label="Active Overrides" value={overrides.length} color="amber" icon="bolt" />
        <StatCard
          label="Cohorts Covered"
          value={new Set(weeklyTimetables.map((t) => t.sectionId)).size}
          color="emerald"
          icon="users"
        />
      </div>

      {/* ── Tab Nav ── */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit" suppressHydrationWarning>
        <button
          type="button"
          onClick={() => setActiveTab("weekly")}
          className={`inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition ${
            activeTab === "weekly"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <CalendarIcon className="w-4 h-4 text-indigo-600" />
          <span>Weekly Schedules</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("overrides")}
          className={`inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition ${
            activeTab === "overrides"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <BoltIcon className="w-4 h-4 text-amber-500" />
          <span>Overrides &amp; Changes</span>
        </button>
      </div>

      {/* ── Tab Panels ── */}
      {activeTab === "weekly" && (
        <WeeklySchedulePanel
          timetables={weeklyTimetables}
          cohortOptions={cohortOptions}
          isPending={isPending}
          startTransition={startTransition}
          addToast={addToast}
          onSaved={(item) => {
            setWeeklyTimetables((prev) => {
              const idx = prev.findIndex((t) => t.id === item.id || t.sectionId === item.sectionId);
              if (idx >= 0) { const next = [...prev]; next[idx] = item; return next; }
              return [item, ...prev];
            });
          }}
          onDeleted={(id) => setWeeklyTimetables((prev) => prev.filter((t) => t.id !== id))}
        />
      )}

      {activeTab === "overrides" && (
        <OverridesPanel
          overrides={overrides}
          cohortOptions={cohortOptions}
          isPending={isPending}
          startTransition={startTransition}
          addToast={addToast}
          onSaved={(item) => {
            setOverrides((prev) => {
              const idx = prev.findIndex((o) => o.id === item.id);
              if (idx >= 0) { const next = [...prev]; next[idx] = item; return next; }
              return [item, ...prev];
            });
          }}
          onDeleted={(id) => setOverrides((prev) => prev.filter((o) => o.id !== id))}
        />
      )}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label, value, color, icon,
}: { label: string; value: number; color: string; icon: string }) {
  const colors: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    amber: "bg-amber-50 text-amber-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center font-bold ${colors[color]}`}>
          {icon === "calendar" && <CalendarIcon className="w-5 h-5" />}
          {icon === "bolt" && <BoltIcon className="w-5 h-5" />}
          {icon === "users" && <UsersIcon className="w-5 h-5" />}
        </div>
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase">{label}</p>
          <p className="text-xl font-extrabold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// WEEKLY SCHEDULE PANEL
// ═══════════════════════════════════════════════════════════════════════════════

interface WeeklySchedulePanelProps {
  timetables: AdminWeeklyTimetableItem[];
  cohortOptions: CohortOption[];
  isPending: boolean;
  startTransition: (fn: () => void) => void;
  addToast: (msg: string, type: "success" | "error" | "info") => void;
  onSaved: (item: AdminWeeklyTimetableItem) => void;
  onDeleted: (id: string) => void;
}

function WeeklySchedulePanel({
  timetables, cohortOptions, isPending, startTransition, addToast, onSaved, onDeleted,
}: WeeklySchedulePanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCohort, setSelectedCohort] = useState<CohortOption | null>(null);

  // Day-specific time slots (each weekday has its own independent array of slots)
  const [dayTimeSlots, setDayTimeSlots] = useState<Record<Weekday, ITimeSlot[]>>(() => ({
    monday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
    tuesday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
    wednesday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
    thursday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
    friday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
  }));

  // schedule[day][slotIdx] = class entry or null (empty period)
  const [schedule, setSchedule] = useState<Record<Weekday, (IWeeklyClassEntry | null)[]>>(
    () => {
      const s: any = {};
      for (const d of WEEKDAYS) s[d] = DEFAULT_TIME_SLOTS.map(() => null);
      return s;
    }
  );
  const [activeDay, setActiveDay] = useState<Weekday>("monday");
  const [filterSearch, setFilterSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setSelectedCohort(null);
    setDayTimeSlots({
      monday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
      tuesday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
      wednesday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
      thursday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
      friday: DEFAULT_TIME_SLOTS.map((s) => ({ ...s })),
    });
    const s: any = {};
    for (const d of WEEKDAYS) s[d] = DEFAULT_TIME_SLOTS.map(() => null);
    setSchedule(s);
    setActiveDay("monday");
    setShowForm(false);
  };

  const loadForEdit = (item: AdminWeeklyTimetableItem) => {
    const cohort = cohortOptions.find((c) => c.sectionId === item.sectionId) || null;
    setEditingId(item.id);
    setSelectedCohort(cohort);

    const loadedDaySlots: Record<Weekday, ITimeSlot[]> = {
      monday: normalizeDaySlots(item.dayTimeSlots?.monday || item.timeSlots),
      tuesday: normalizeDaySlots(item.dayTimeSlots?.tuesday || item.timeSlots),
      wednesday: normalizeDaySlots(item.dayTimeSlots?.wednesday || item.timeSlots),
      thursday: normalizeDaySlots(item.dayTimeSlots?.thursday || item.timeSlots),
      friday: normalizeDaySlots(item.dayTimeSlots?.friday || item.timeSlots),
    };
    setDayTimeSlots(loadedDaySlots);

    const s: any = {};
    for (const d of WEEKDAYS) {
      const slots = loadedDaySlots[d];
      const dayClasses = item.schedule[d] || [];
      s[d] = slots.map((slot, idx) => {
        const found = dayClasses.find((c) => c.slotIndex === idx);
        return found || null;
      });
    }
    setSchedule(s);
    setShowForm(true);
    setActiveDay("monday");
    window.scrollTo({ top: 0, behavior: "smooth" });
    addToast(`Loaded schedule for "${item.cohortKey}" into editor`, "info");
  };

  // Localized time slot update: only modifies the active day's slots
  const updateSlotTime = (day: Weekday, idx: number, field: "startTime" | "endTime", value: string) => {
    setDayTimeSlots((prev) => {
      const daySlots = normalizeDaySlots(prev[day]);
      daySlots[idx] = { ...daySlots[idx], [field]: value };
      return { ...prev, [day]: daySlots };
    });

    // Also keep the startTime/endTime in schedule[day][idx] synchronized if a class exists
    setSchedule((prev) => {
      const dayClasses = [...(prev[day] || [])];
      if (dayClasses[idx]) {
        dayClasses[idx] = {
          ...dayClasses[idx]!,
          [field]: value,
        };
        return { ...prev, [day]: dayClasses };
      }
      return prev;
    });
  };

  const handleSlotBlur = (day: Weekday, idx: number, field: "startTime" | "endTime") => {
    setDayTimeSlots((prev) => {
      const daySlots = normalizeDaySlots(prev[day]);
      const currentVal = daySlots[idx]?.[field]?.trim();
      if (!currentVal) {
        const defaultVal = DEFAULT_TIME_SLOTS[idx]?.[field] || "00:00";
        daySlots[idx] = {
          ...daySlots[idx],
          [field]: defaultVal,
        };
        return { ...prev, [day]: daySlots };
      }
      return prev;
    });
  };

  const copyDaySlotsToAll = (sourceDay: Weekday) => {
    const slotsToCopy = normalizeDaySlots(dayTimeSlots[sourceDay]);
    setDayTimeSlots({
      monday: slotsToCopy.map((s) => ({ ...s })),
      tuesday: slotsToCopy.map((s) => ({ ...s })),
      wednesday: slotsToCopy.map((s) => ({ ...s })),
      thursday: slotsToCopy.map((s) => ({ ...s })),
      friday: slotsToCopy.map((s) => ({ ...s })),
    });
    setSchedule((prev) => {
      const nextSchedule: any = {};
      for (const d of WEEKDAYS) {
        nextSchedule[d] = (prev[d] || []).map((c, idx) => {
          if (!c) return null;
          return {
            ...c,
            startTime: slotsToCopy[idx]?.startTime || c.startTime,
            endTime: slotsToCopy[idx]?.endTime || c.endTime,
          };
        });
      }
      return nextSchedule;
    });
    addToast(`Copied ${WEEKDAY_LABELS[sourceDay]}'s slot timings to all weekdays`, "info");
  };

  const resetActiveDaySlots = (day: Weekday) => {
    const defaultSlots = DEFAULT_TIME_SLOTS.map((s) => ({ ...s }));
    setDayTimeSlots((prev) => ({ ...prev, [day]: defaultSlots }));
    setSchedule((prev) => {
      const dayClasses = [...(prev[day] || [])];
      const updated = dayClasses.map((c, idx) => {
        if (!c) return null;
        return {
          ...c,
          startTime: defaultSlots[idx]?.startTime || c.startTime,
          endTime: defaultSlots[idx]?.endTime || c.endTime,
        };
      });
      return { ...prev, [day]: updated };
    });
    addToast(`Reset ${WEEKDAY_LABELS[day]}'s slot timings to default`, "info");
  };

  const updateClass = (day: Weekday, slotIdx: number, field: keyof IWeeklyClassEntry, value: string) => {
    setSchedule((prev) => {
      const dayArr = [...(prev[day] || [])];
      const activeSlot = dayTimeSlots[day]?.[slotIdx] || DEFAULT_TIME_SLOTS[slotIdx];
      const existing = dayArr[slotIdx] || {
        slotIndex: slotIdx,
        startTime: activeSlot?.startTime || "",
        endTime: activeSlot?.endTime || "",
        subjectName: "",
        subjectCode: "",
        facultyName: "",
        roomNumber: "",
      };
      dayArr[slotIdx] = { ...existing, [field]: value };
      return { ...prev, [day]: dayArr };
    });
  };

  const clearSlot = (day: Weekday, slotIdx: number) => {
    setSchedule((prev) => {
      const dayArr = [...(prev[day] || [])];
      dayArr[slotIdx] = null;
      return { ...prev, [day]: dayArr };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCohort) {
      addToast("Please select a Target Cohort / Section.", "error");
      return;
    }

    const cleanDayTimeSlots: DayTimeSlotsMap = {
      monday: normalizeDaySlots(dayTimeSlots.monday),
      tuesday: normalizeDaySlots(dayTimeSlots.tuesday),
      wednesday: normalizeDaySlots(dayTimeSlots.wednesday),
      thursday: normalizeDaySlots(dayTimeSlots.thursday),
      friday: normalizeDaySlots(dayTimeSlots.friday),
    };

    // Build schedule map (only filled entries)
    const scheduleMap: WeeklyScheduleMap = {
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
    };
    for (const d of WEEKDAYS) {
      const slots = cleanDayTimeSlots[d];
      scheduleMap[d] = (schedule[d] || [])
        .map((entry, idx) => {
          if (!entry) return null;
          if (!entry.subjectName?.trim()) return null;
          const fallback = DEFAULT_TIME_SLOTS[idx] || { startTime: "00:00", endTime: "00:00" };
          return {
            ...entry,
            slotIndex: idx,
            startTime: slots[idx]?.startTime || entry.startTime || fallback.startTime,
            endTime: slots[idx]?.endTime || entry.endTime || fallback.endTime,
            subjectCode: entry.subjectCode?.toUpperCase() || "",
          } as IWeeklyClassEntry;
        })
        .filter(Boolean) as IWeeklyClassEntry[];
    }

    const input: SaveWeeklyTimetableInput = {
      id: editingId || undefined,
      sectionId: selectedCohort.sectionId,
      semesterId: selectedCohort.semesterId,
      courseId: selectedCohort.courseId,
      departmentId: selectedCohort.departmentId,
      cohortKey: selectedCohort.cohortKey,
      dayTimeSlots: cleanDayTimeSlots,
      timeSlots: cleanDayTimeSlots.monday || DEFAULT_TIME_SLOTS,
      schedule: scheduleMap,
    };

    startTransition(async () => {
      const res = await saveWeeklyTimetable(input);
      if (res.success && res.timetable) {
        onSaved(res.timetable);
        addToast(res.message, "success");
        resetForm();
      } else {
        addToast(res.message || "Failed to save timetable", "error");
      }
    });
  };

  const handleDelete = (id: string, label: string) => {
    if (!confirm(`Delete weekly timetable for "${label}"?`)) return;
    startTransition(async () => {
      const res = await deleteWeeklyTimetable(id);
      if (res.success) {
        onDeleted(id);
        addToast(res.message, "success");
        if (editingId === id) resetForm();
      } else {
        addToast(res.message, "error");
      }
    });
  };

  const filtered = timetables.filter((t) =>
    !filterSearch || t.cohortKey.toLowerCase().includes(filterSearch.toLowerCase())
  );

  const currentActiveDaySlots = normalizeDaySlots(dayTimeSlots[activeDay]);

  return (
    <div className="space-y-6">
      {/* ── Form ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 bg-gray-50/70 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-indigo-600 animate-pulse" />
            <h2 className="font-bold text-gray-900 text-base">
              {editingId ? "Edit Weekly Schedule" : "Create New Weekly Schedule"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!showForm && !editingId && (
              <button
                onClick={() => setShowForm(true)}
                className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 transition"
              >
                + New Schedule
              </button>
            )}
            {(showForm || editingId) && (
              <button
                onClick={resetForm}
                className="text-xs font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-200 px-3 py-1.5 rounded-lg shadow-xs hover:bg-gray-50 transition"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {(showForm || editingId) && (
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Cohort Selector */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                Target Cohort / Section <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedCohort?.sectionId || ""}
                onChange={(e) => {
                  const opt = cohortOptions.find((c) => c.sectionId === e.target.value) || null;
                  setSelectedCohort(opt);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition bg-white"
              >
                <option value="">— Select Department › Course › Semester › Section —</option>
                {cohortOptions.map((opt) => (
                  <option key={opt.sectionId} value={opt.sectionId}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {selectedCohort && (
                <p className="mt-1.5 text-xs text-indigo-600 font-medium">
                  ✓ Selected: {selectedCohort.cohortKey}
                </p>
              )}
            </div>

            {/* Day Selector Tabs */}
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-gray-100 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Select Weekday to Edit</h3>
                  <p className="text-xs text-gray-500">
                    Slot timings and lecture schedules are configured per-day.
                  </p>
                </div>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {WEEKDAYS.map((day) => {
                  const filledCount = (schedule[day] || []).filter(Boolean).filter(
                    (e) => e && e.subjectName?.trim()
                  ).length;
                  const isSelected = activeDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setActiveDay(day)}
                      className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl shrink-0 transition border ${
                        isSelected
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20"
                          : "bg-white text-gray-700 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30"
                      }`}
                    >
                      <span>{WEEKDAY_LABELS[day]}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                          isSelected ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {filledCount} classes
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Slot Editor Localized to Active Day */}
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/20 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-indigo-100/60">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse" />
                    <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                      {WEEKDAY_LABELS[activeDay]} Time Slots
                    </h4>
                    <span className="text-[10px] text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-md font-semibold">
                      Day-Specific
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Adjust slot timings for {WEEKDAY_LABELS[activeDay]} (e.g. 2-hour lab sessions). Edits made here only affect {WEEKDAY_LABELS[activeDay]}.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyDaySlotsToAll(activeDay)}
                    className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 bg-white border border-indigo-200 px-2.5 py-1 rounded-lg hover:bg-indigo-50 transition"
                    title={`Copy ${WEEKDAY_LABELS[activeDay]}'s slot timings to all other weekdays`}
                  >
                    Copy to All Days
                  </button>
                  <button
                    type="button"
                    onClick={() => resetActiveDaySlots(activeDay)}
                    className="text-[11px] font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-200 px-2.5 py-1 rounded-lg hover:bg-gray-50 transition"
                    title="Reset this day's timings back to standard university default"
                  >
                    Reset to Default
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {currentActiveDaySlots.map((slot, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg p-2 shadow-xs focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-200"
                  >
                    <span className="text-[10px] font-bold text-gray-400 w-4">#{idx + 1}</span>
                    <input
                      type="text"
                      value={slot.startTime}
                      onChange={(e) => updateSlotTime(activeDay, idx, "startTime", e.target.value)}
                      onBlur={() => handleSlotBlur(activeDay, idx, "startTime")}
                      className="w-full text-[11px] text-center px-1 py-0.5 rounded border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-indigo-400 outline-none font-mono"
                      placeholder={DEFAULT_TIME_SLOTS[idx]?.startTime || "09:00"}
                    />
                    <span className="text-gray-400 text-xs">–</span>
                    <input
                      type="text"
                      value={slot.endTime}
                      onChange={(e) => updateSlotTime(activeDay, idx, "endTime", e.target.value)}
                      onBlur={() => handleSlotBlur(activeDay, idx, "endTime")}
                      className="w-full text-[11px] text-center px-1 py-0.5 rounded border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-indigo-400 outline-none font-mono"
                      placeholder={DEFAULT_TIME_SLOTS[idx]?.endTime || "09:55"}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Lecture Slots List for Active Day */}
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-gray-100 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    {WEEKDAY_LABELS[activeDay]} Lectures & Labs
                  </h3>
                  <p className="text-xs text-gray-500">
                    Assign subjects and faculty for each period. Leave slots empty for free periods.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {currentActiveDaySlots.map((slot, slotIdx) => {
                  const entry = schedule[activeDay]?.[slotIdx];
                  const isFilled = entry && entry.subjectName?.trim();

                  return (
                    <div
                      key={slotIdx}
                      className={`rounded-xl border p-3.5 transition ${
                        isFilled
                          ? "border-indigo-200 bg-indigo-50/30"
                          : "border-gray-200 bg-gray-50/50 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-gray-600">Period #{slotIdx + 1}</span>
                          <span className="font-mono text-[11px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                            {slot.startTime} – {slot.endTime}
                          </span>
                        </div>

                        {isFilled ? (
                          <button
                            type="button"
                            onClick={() => clearSlot(activeDay, slotIdx)}
                            className="text-[11px] text-red-500 hover:text-red-700 font-semibold"
                          >
                            Clear Period ×
                          </button>
                        ) : (
                          <span className="text-[11px] text-gray-400 italic">Empty / Free Period</span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                        <input
                          type="text"
                          placeholder="Subject Name"
                          value={entry?.subjectName || ""}
                          onChange={(e) => updateClass(activeDay, slotIdx, "subjectName", e.target.value)}
                          className="col-span-2 md:col-span-1 px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Code (e.g. CS501)"
                          value={entry?.subjectCode || ""}
                          onChange={(e) => updateClass(activeDay, slotIdx, "subjectCode", e.target.value.toUpperCase())}
                          className="px-2.5 py-1.5 text-xs font-mono uppercase rounded-lg border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Faculty Name"
                          value={entry?.facultyName || ""}
                          onChange={(e) => updateClass(activeDay, slotIdx, "facultyName", e.target.value)}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Room / Lab"
                          value={entry?.roomNumber || ""}
                          onChange={(e) => updateClass(activeDay, slotIdx, "roomNumber", e.target.value)}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Summary Preview */}
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
              <p className="text-xs font-bold text-gray-700 mb-2">Weekly Schedule Overview</p>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const count = (schedule[day] || []).filter((e) => e?.subjectName?.trim()).length;
                  return (
                    <span
                      key={day}
                      className={`text-xs px-2.5 py-1 rounded-lg font-semibold ${
                        count > 0 ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {WEEKDAY_LABELS[day].slice(0, 3)}: {count} class{count !== 1 ? "es" : ""}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 disabled:opacity-50 transition flex items-center gap-2"
              >
                {isPending && <Spinner />}
                {editingId ? "Update Weekly Timetable" : "Publish Weekly Timetable"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── Existing Timetables List ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-gray-900">Published Weekly Schedules</h2>
            <p className="text-xs text-gray-500">Browse and manage existing cohort timetables.</p>
          </div>
          <input
            type="text"
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            placeholder="Search by cohort..."
            className="pl-3.5 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none min-w-[200px]"
          />
        </div>

        <div className="divide-y divide-gray-100">
          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <CalendarIcon className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <h3 className="font-bold text-gray-900 text-sm">No Weekly Timetables</h3>
              <p className="text-xs text-gray-500 mt-1">
                {filterSearch ? "No results for your search." : "Click 'New Schedule' above to create one."}
              </p>
            </div>
          ) : (
            filtered.map((item) => (
              <WeeklyTimetableCard
                key={item.id}
                item={item}
                onEdit={() => loadForEdit(item)}
                onDelete={() => handleDelete(item.id, item.cohortKey)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function WeeklyTimetableCard({
  item, onEdit, onDelete,
}: { item: AdminWeeklyTimetableItem; onEdit: () => void; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const totalClasses = WEEKDAYS.reduce((acc, d) => acc + (item.schedule[d]?.length || 0), 0);

  const cardDaySlots = item.dayTimeSlots || {
    monday: item.timeSlots || DEFAULT_TIME_SLOTS,
    tuesday: item.timeSlots || DEFAULT_TIME_SLOTS,
    wednesday: item.timeSlots || DEFAULT_TIME_SLOTS,
    thursday: item.timeSlots || DEFAULT_TIME_SLOTS,
    friday: item.timeSlots || DEFAULT_TIME_SLOTS,
  };

  return (
    <div className="p-5 hover:bg-gray-50/50 transition">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
            {item.cohortKey.split(">").pop()?.trim()[0] || "?"}
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm leading-tight">{item.cohortKey}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {totalClasses} class{totalClasses !== 1 ? "es" : ""} across the week •{" "}
              {WEEKDAYS.filter((d) => item.schedule[d]?.length > 0).length} active days
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setExpanded((p) => !p)}
            className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg border border-gray-200 transition"
          >
            {expanded ? "Collapse" : "Preview"}
          </button>
          <button
            onClick={onEdit}
            className="px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 rounded-lg border border-indigo-200 transition"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition"
          >
            Delete
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="text-left text-[11px] font-bold text-gray-500 pb-2 pr-3 uppercase">Period</th>
                {WEEKDAYS.map((d) => (
                  <th key={d} className="text-center text-[11px] font-bold text-gray-500 pb-2 px-2 uppercase">
                    {WEEKDAY_LABELS[d].slice(0, 3)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DEFAULT_TIME_SLOTS.map((_, idx) => (
                <tr key={idx} className="border-t border-gray-100">
                  <td className="py-2 pr-3 font-semibold text-[11px] text-gray-500 whitespace-nowrap">
                    Slot #{idx + 1}
                  </td>
                  {WEEKDAYS.map((d) => {
                    const cls = item.schedule[d]?.find((c) => c.slotIndex === idx);
                    const slot = cardDaySlots[d]?.[idx] || item.timeSlots?.[idx] || DEFAULT_TIME_SLOTS[idx];
                    return (
                      <td key={d} className="py-2 px-2 text-center align-middle">
                        {cls ? (
                          <div className="text-center">
                            <div className="font-bold text-[11px] text-gray-900">{cls.subjectCode}</div>
                            <div className="text-[10px] text-gray-500 truncate max-w-[85px] mx-auto">{cls.subjectName}</div>
                            <div className="text-[10px] font-mono text-indigo-600 font-medium">
                              {cls.startTime}–{cls.endTime}
                            </div>
                          </div>
                        ) : (
                          <div className="text-center text-gray-300 font-mono text-[10px]">
                            {slot ? `${slot.startTime}–${slot.endTime}` : "—"}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// OVERRIDES PANEL
// ═══════════════════════════════════════════════════════════════════════════════

interface OverridesPanelProps {
  overrides: AdminOverrideItem[];
  cohortOptions: CohortOption[];
  isPending: boolean;
  startTransition: (fn: () => void) => void;
  addToast: (msg: string, type: "success" | "error" | "info") => void;
  onSaved: (item: AdminOverrideItem) => void;
  onDeleted: (id: string) => void;
}

function OverridesPanel({
  overrides, cohortOptions, isPending, startTransition, addToast, onSaved, onDeleted,
}: OverridesPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [date, setDate] = useState("");
  const [todayDate, setTodayDate] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [scopeType, setScopeType] = useState<OverrideScopeType>("all");
  const [selectedDeptId, setSelectedDeptId] = useState("");
  const [selectedDeptName, setSelectedDeptName] = useState("");
  const [selectedCohort, setSelectedCohort] = useState<CohortOption | null>(null);
  const [overrideType, setOverrideType] = useState<OverrideType>("holiday");
  const [description, setDescription] = useState("");
  const [classes, setClasses] = useState<OverrideClassEntry[]>([]);
  const [targetSlot, setTargetSlot] = useState({ startTime: "", endTime: "" });

  // Compute today's IST date client-side after mount to prevent React hydration mismatches
  useEffect(() => {
    setTodayDate(getTodayISTDate());
  }, []);

  // Unique departments from cohortOptions
  const departments = Array.from(
    new Map(cohortOptions.map((c) => [c.departmentId, { id: c.departmentId, name: c.departmentName }])).values()
  );

  const resetForm = () => {
    setEditingId(null);
    setShowForm(false);
    setDate("");
    setDateError(null);
    setScopeType("all");
    setSelectedDeptId("");
    setSelectedDeptName("");
    setSelectedCohort(null);
    setOverrideType("holiday");
    setDescription("");
    setClasses([]);
    setTargetSlot({ startTime: "", endTime: "" });
  };

  const loadForEdit = (item: AdminOverrideItem) => {
    setEditingId(item.id);
    setDate(item.date.split("T")[0]);
    setDateError(null);
    setScopeType(item.scopeType);
    setSelectedDeptId(item.departmentId || "");
    setSelectedDeptName(item.departmentName || "");
    setSelectedCohort(cohortOptions.find((c) => c.sectionId === item.sectionId) || null);
    setOverrideType(item.overrideType);
    setDescription(item.description || "");
    setClasses(item.replacementClasses || []);
    setTargetSlot(item.targetSlot || { startTime: "", endTime: "" });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addClassRow = () => {
    setClasses((prev) => [
      ...prev,
      { startTime: "", endTime: "", subjectName: "", subjectCode: "", facultyName: "", roomNumber: "" },
    ]);
  };

  const updateClassRow = (idx: number, field: keyof OverrideClassEntry, value: string) => {
    setClasses((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  const removeClassRow = (idx: number) => {
    setClasses((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currentToday = getTodayISTDate();
    setTodayDate(currentToday);

    if (!date) {
      const msg = "Override date is required.";
      setDateError(msg);
      addToast(msg, "error");
      return;
    }

    const normalizedDate = normalizeOverrideDate(date);
    if (!normalizedDate) {
      const msg = "Please enter a valid override date.";
      setDateError(msg);
      addToast(msg, "error");
      return;
    }

    if (normalizedDate < currentToday) {
      const msg = "Cannot create an override for a past date. Please select today or a future date.";
      setDateError(msg);
      addToast(msg, "error");
      return;
    }

    setDateError(null);

    const input: SaveOverrideInput = {
      id: editingId || undefined,
      date: normalizedDate,
      scopeType,
      departmentId: scopeType === "department" ? selectedDeptId : undefined,
      departmentName: scopeType === "department" ? selectedDeptName : undefined,
      sectionId: scopeType === "cohort" ? selectedCohort?.sectionId : undefined,
      cohortKey: scopeType === "cohort" ? selectedCohort?.cohortKey : undefined,
      overrideType,
      description: description.trim() || undefined,
      replacementClasses: overrideType !== "holiday" ? classes : undefined,
      targetSlot: overrideType === "slot_schedule" ? targetSlot : undefined,
    };

    startTransition(async () => {
      const res = await saveOverride(input);
      if (res.success && res.override) {
        onSaved(res.override);
        addToast(res.message, "success");
        resetForm();
      } else {
        if (res.message && res.message.toLowerCase().includes("date")) {
          setDateError(res.message);
        }
        addToast(res.message || "Failed to save override", "error");
      }
    });
  };

  const handleDelete = (id: string, label: string) => {
    if (!confirm(`Delete override for "${label}"?`)) return;
    startTransition(async () => {
      const res = await deleteOverride(id);
      if (res.success) {
        onDeleted(id);
        addToast(res.message, "success");
        if (editingId === id) resetForm();
      } else {
        addToast(res.message, "error");
      }
    });
  };

  const overrideTypeColors: Record<OverrideType, string> = {
    holiday: "bg-red-100 text-red-700 border-red-200",
    day_schedule: "bg-blue-100 text-blue-700 border-blue-200",
    slot_schedule: "bg-purple-100 text-purple-700 border-purple-200",
  };

  const overrideTypeLabels: Record<OverrideType, string> = {
    holiday: "🏖️ Holiday",
    day_schedule: "📋 Full Day Override",
    slot_schedule: "🔄 Slot Override",
  };

  const scopeLabels: Record<OverrideScopeType, string> = {
    all: "All Cohorts (College-Wide)",
    department: "Specific Department",
    cohort: "Specific Cohort",
  };

  return (
    <div className="space-y-6">
      {/* ── Info Banner ── */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3">
        <BoltIcon className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-amber-800">Overrides & Changes Module</p>
          <p className="text-xs text-amber-700 mt-0.5">
            Use this to handle <strong>holidays, seminars, events,</strong> or <strong>special schedules</strong> that override
            the master timetable on specific dates. Saturday is a holiday by default — use an override to schedule
            Saturday classes as an exception.
          </p>
        </div>
      </div>

      {/* ── Form Panel ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 bg-gray-50/70 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-amber-500 animate-pulse" />
            <h2 className="font-bold text-gray-900 text-base">
              {editingId ? "Edit Override" : "Create New Override"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!showForm && !editingId && (
              <button
                onClick={() => setShowForm(true)}
                className="px-4 py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-xl shadow-md shadow-amber-500/20 transition"
              >
                + New Override
              </button>
            )}
            {(showForm || editingId) && (
              <button
                onClick={resetForm}
                className="text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {(showForm || editingId) && (
          <form noValidate onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Date Picker */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                  Override Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={date}
                  min={todayDate || undefined}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (dateError) setDateError(null);
                  }}
                  required
                  aria-invalid={Boolean(dateError)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:ring-2 outline-none transition ${
                    dateError
                      ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-100"
                      : "border-gray-300 focus:border-amber-500 focus:ring-amber-100"
                  }`}
                />
                {dateError ? (
                  <p role="alert" className="mt-1.5 text-xs font-semibold text-red-600">
                    {dateError}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-gray-500">
                    Select today or a future date this override applies to.
                  </p>
                )}
              </div>

              {/* Override Type */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                  Override Type <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["holiday", "day_schedule", "slot_schedule"] as OverrideType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => { setOverrideType(type); if (type !== "slot_schedule") setTargetSlot({ startTime: "", endTime: "" }); }}
                      className={`py-2 px-2 text-center rounded-xl text-[11px] font-bold border transition ${
                        overrideType === type
                          ? overrideTypeColors[type]
                          : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      {overrideTypeLabels[type]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Target Scope */}
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-2">
                Target Scope <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(["all", "department", "cohort"] as OverrideScopeType[]).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => setScopeType(scope)}
                    className={`py-3 px-4 text-left rounded-xl text-xs font-semibold border transition ${
                      scopeType === scope
                        ? "bg-gray-900 text-white border-gray-900 shadow-sm"
                        : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
                    }`}
                  >
                    <div className="font-bold">
                      {scope === "all" && "🏫 College-Wide"}
                      {scope === "department" && "🏢 Department"}
                      {scope === "cohort" && "👥 Specific Cohort"}
                    </div>
                    <div className={`text-[10px] mt-0.5 ${scopeType === scope ? "text-gray-300" : "text-gray-500"}`}>
                      {scopeLabels[scope]}
                    </div>
                  </button>
                ))}
              </div>

              {/* Department Selector */}
              {scopeType === "department" && (
                <div className="mt-3">
                  <select
                    value={selectedDeptId}
                    onChange={(e) => {
                      const dept = departments.find((d) => d.id === e.target.value);
                      setSelectedDeptId(e.target.value);
                      setSelectedDeptName(dept?.name || "");
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-100 outline-none bg-white"
                  >
                    <option value="">— Select Department —</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Cohort Selector */}
              {scopeType === "cohort" && (
                <div className="mt-3">
                  <select
                    value={selectedCohort?.sectionId || ""}
                    onChange={(e) => setSelectedCohort(cohortOptions.find((c) => c.sectionId === e.target.value) || null)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-100 outline-none bg-white"
                  >
                    <option value="">— Select Department › Course › Semester › Section —</option>
                    {cohortOptions.map((opt) => (
                      <option key={opt.sectionId} value={opt.sectionId}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Holiday Description */}
            {overrideType === "holiday" && (
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                  Holiday Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder='e.g. "Diwali Holiday", "Unexpected College Closure", "National Holiday"'
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none transition"
                />
                <p className="mt-1 text-xs text-gray-500">
                  This text is shown to students as the holiday banner.
                </p>
              </div>
            )}

            {/* Slot Override Target */}
            {overrideType === "slot_schedule" && (
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                  Specific Time Slot to Override
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={targetSlot.startTime}
                    onChange={(e) => setTargetSlot((p) => ({ ...p, startTime: e.target.value }))}
                    placeholder="Start (e.g. 09:00)"
                    className="flex-1 px-3 py-2 text-sm font-mono rounded-xl border border-gray-300 focus:border-purple-400 outline-none"
                  />
                  <span className="text-gray-400">→</span>
                  <input
                    type="text"
                    value={targetSlot.endTime}
                    onChange={(e) => setTargetSlot((p) => ({ ...p, endTime: e.target.value }))}
                    placeholder="End (e.g. 09:55)"
                    className="flex-1 px-3 py-2 text-sm font-mono rounded-xl border border-gray-300 focus:border-purple-400 outline-none"
                  />
                </div>
              </div>
            )}

            {/* Replacement Classes (for day_schedule / slot_schedule) */}
            {(overrideType === "day_schedule" || overrideType === "slot_schedule") && (
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-gray-100 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      {overrideType === "day_schedule" ? "Replacement Day Schedule" : "Replacement Classes for Slot"}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {overrideType === "day_schedule"
                        ? "These classes will replace the entire day's schedule."
                        : "This class will replace the specific slot only."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addClassRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition"
                  >
                    + Add Class
                  </button>
                </div>

                <div className="space-y-3">
                  {classes.map((cls, idx) => (
                    <div key={idx} className="rounded-xl border border-gray-200 bg-gray-50/50 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-gray-500">Class #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeClassRow(idx)}
                          className="text-xs text-red-500 hover:text-red-700 font-semibold"
                        >
                          Remove ×
                        </button>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                        <div className="md:col-span-2">
                          <input
                            type="text"
                            placeholder="Subject Name"
                            value={cls.subjectName}
                            onChange={(e) => updateClassRow(idx, "subjectName", e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder="Code"
                          value={cls.subjectCode}
                          onChange={(e) => updateClassRow(idx, "subjectCode", e.target.value.toUpperCase())}
                          className="px-2.5 py-1.5 text-xs font-mono uppercase rounded-lg border border-gray-300 bg-white focus:border-indigo-500 outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Faculty"
                          value={cls.facultyName}
                          onChange={(e) => updateClassRow(idx, "facultyName", e.target.value)}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Room / Lab"
                          value={cls.roomNumber}
                          onChange={(e) => updateClassRow(idx, "roomNumber", e.target.value)}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:border-indigo-500 outline-none"
                        />
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            placeholder="Start"
                            value={cls.startTime}
                            onChange={(e) => updateClassRow(idx, "startTime", e.target.value)}
                            className="w-1/2 px-2 py-1.5 text-[11px] font-mono rounded-lg border border-gray-300 bg-white focus:border-indigo-500 outline-none text-center"
                          />
                          <span className="text-gray-400 text-xs">-</span>
                          <input
                            type="text"
                            placeholder="End"
                            value={cls.endTime}
                            onChange={(e) => updateClassRow(idx, "endTime", e.target.value)}
                            className="w-1/2 px-2 py-1.5 text-[11px] font-mono rounded-lg border border-gray-300 bg-white focus:border-indigo-500 outline-none text-center"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  {classes.length === 0 && (
                    <div className="text-center py-6 text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
                      No replacement classes added yet. Click "+ Add Class" above.
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-6 py-2.5 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-xl shadow-md shadow-amber-500/20 disabled:opacity-50 transition flex items-center gap-2"
              >
                {isPending && <Spinner />}
                {editingId ? "Update Override" : "Save Override"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── Existing Overrides List ── */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-base font-bold text-gray-900">Scheduled Overrides</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            All override rules sorted by date (most recent first).
          </p>
        </div>
        <div className="divide-y divide-gray-100">
          {overrides.length === 0 ? (
            <div className="p-12 text-center">
              <BoltIcon className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <h3 className="font-bold text-gray-900 text-sm">No Overrides Configured</h3>
              <p className="text-xs text-gray-500 mt-1">
                Click "New Override" above to create a holiday, event, or schedule change.
              </p>
            </div>
          ) : (
            overrides.map((item) => (
              <OverrideCard
                key={item.id}
                item={item}
                onEdit={() => loadForEdit(item)}
                onDelete={() => handleDelete(item.id, item.date.split("T")[0])}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function OverrideCard({
  item, onEdit, onDelete,
}: { item: AdminOverrideItem; onEdit: () => void; onDelete: () => void }) {
  const dateStr = new Date(item.date).toLocaleDateString("en-IN", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
    timeZone: "UTC",
  });

  const typeColors: Record<string, string> = {
    holiday: "bg-red-100 text-red-700 border-red-200",
    day_schedule: "bg-blue-100 text-blue-700 border-blue-200",
    slot_schedule: "bg-purple-100 text-purple-700 border-purple-200",
  };

  const scopeColors: Record<string, string> = {
    all: "bg-orange-100 text-orange-700",
    department: "bg-cyan-100 text-cyan-700",
    cohort: "bg-green-100 text-green-700",
  };

  const typeLabels: Record<string, string> = {
    holiday: "🏖️ Holiday",
    day_schedule: "📋 Full Day Override",
    slot_schedule: "🔄 Slot Override",
  };

  const scopeDisplay = item.scopeType === "all"
    ? "College-Wide"
    : item.scopeType === "department"
    ? item.departmentName || "Department"
    : item.cohortKey || "Specific Cohort";

  return (
    <div className="p-5 hover:bg-gray-50/50 transition">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${typeColors[item.overrideType]}`}>
              {typeLabels[item.overrideType]}
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${scopeColors[item.scopeType]}`}>
              {item.scopeType === "all" ? "🏫" : item.scopeType === "department" ? "🏢" : "👥"} {scopeDisplay}
            </span>
          </div>
          <h3 className="font-bold text-gray-900 text-sm">{dateStr}</h3>
          {item.description && (
            <p className="text-xs text-gray-600 italic">"{item.description}"</p>
          )}
          {item.overrideType !== "holiday" && item.replacementClasses && item.replacementClasses.length > 0 && (
            <p className="text-xs text-gray-500">
              {item.replacementClasses.length} replacement class{item.replacementClasses.length !== 1 ? "es" : ""}
              {item.targetSlot ? ` for slot ${item.targetSlot.startTime}–${item.targetSlot.endTime}` : " (full day)"}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onEdit}
            className="px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 rounded-lg border border-amber-200 transition"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
  );
}

function BoltIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
    </svg>
  );
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  );
}

function Spinner() {
  return <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />;
}
