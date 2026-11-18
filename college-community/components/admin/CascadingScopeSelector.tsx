"use client";

import { useId, useMemo, useState, useRef, useEffect } from "react";
import type {
  AcademicDeptOption,
  AcademicCourseOption,
  AcademicSemesterOption,
  AcademicSectionOption,
} from "@/types/audience";
import type { ScopeFormValues } from "@/lib/audience";

// ─── MultiSelectDropdown Component ──────────────────────────────────────────

interface DropdownItem {
  id: string;
  name: string;
  subtitle?: string;
}

interface MultiSelectDropdownProps {
  label: string;
  levelName: string;
  allOptionLabel: string;
  selectedIds: string[];
  options: DropdownItem[];
  onChange: (selectedIds: string[]) => void;
  disabled?: boolean;
  disabledReason?: string;
  helperText?: string;
}

function MultiSelectDropdown({
  label,
  levelName,
  allOptionLabel,
  selectedIds,
  options,
  onChange,
  disabled = false,
  disabledReason,
  helperText,
}: MultiSelectDropdownProps) {
  const componentId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter options based on search query
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter(
      (opt) =>
        opt.name.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q))
    );
  }, [options, searchQuery]);

  // Handle "All" selection
  const handleSelectAll = () => {
    onChange([]);
    setIsOpen(false);
  };

  // Handle item toggle
  const handleToggleItem = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  // Button title / display text
  const buttonDisplayText = useMemo(() => {
    if (disabled) {
      return `All ${levelName}s (Locked)`;
    }
    if (selectedIds.length === 0) {
      return `All ${levelName}s`;
    }
    if (selectedIds.length === 1) {
      const match = options.find((o) => o.id === selectedIds[0]);
      return match ? match.name : `1 ${levelName} Selected`;
    }
    return `${selectedIds.length} ${levelName}s Selected`;
  }, [disabled, levelName, selectedIds, options]);

  return (
    <div className="relative" ref={dropdownRef}>
      <label
        htmlFor={`${componentId}-btn`}
        className="block text-[11px] font-semibold uppercase tracking-wider text-gray-700 mb-1"
      >
        {label}
      </label>

      {/* Trigger Button */}
      <button
        id={`${componentId}-btn`}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-2 text-left text-xs shadow-2xs transition focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed ${
          isOpen ? "border-indigo-600 ring-2 ring-indigo-600/20" : ""
        }`}
      >
        <span className="truncate pr-2 font-medium text-gray-900 disabled:text-gray-400">
          {buttonDisplayText}
        </span>
        <svg
          className={`w-3.5 h-3.5 shrink-0 text-gray-400 transition-transform ${
            isOpen ? "rotate-180 text-indigo-600" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {/* Popover / Multi-Select Menu */}
      {isOpen && !disabled && (
        <div className="absolute z-40 left-0 right-0 mt-1 max-h-64 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl ring-1 ring-black/5 flex flex-col">
          {/* Search box if list has more than 5 options */}
          {options.length > 5 && (
            <div className="p-2 border-b border-gray-100 bg-gray-50/50">
              <input
                type="text"
                placeholder={`Search ${levelName}s...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-800 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </div>
          )}

          <div className="overflow-y-auto p-1.5 space-y-0.5">
            {/* "All" Option */}
            <button
              type="button"
              onClick={handleSelectAll}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition ${
                selectedIds.length === 0
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  readOnly
                  checked={selectedIds.length === 0}
                  className="h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600 pointer-events-none"
                />
                <span>{allOptionLabel}</span>
              </div>
              {selectedIds.length === 0 && (
                <span className="text-indigo-600 font-bold text-xs">✓ Active</span>
              )}
            </button>

            <div className="my-1 border-t border-gray-100" />

            {/* Specific Options with Checkboxes */}
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isChecked = selectedIds.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer select-none transition ${
                      isChecked
                        ? "bg-indigo-50/70 text-indigo-900 font-semibold"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleItem(opt.id)}
                        className="h-3.5 w-3.5 shrink-0 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                      />
                      <span className="truncate">{opt.name}</span>
                    </div>
                    {opt.subtitle && (
                      <span className="text-[10px] text-gray-400 shrink-0 ml-1">
                        {opt.subtitle}
                      </span>
                    )}
                  </label>
                );
              })
            ) : (
              <p className="p-3 text-center text-[11px] text-gray-400">
                {searchQuery ? "No matches found" : `No ${levelName}s available`}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Helper text */}
      <p className="mt-1 text-[10px] text-gray-400">
        {disabled ? disabledReason : helperText || `${options.length} options available`}
      </p>
    </div>
  );
}

// ─── Main CascadingScopeSelector Component ──────────────────────────────────

interface CascadingScopeSelectorProps {
  departments: AcademicDeptOption[];
  value: ScopeFormValues;
  onChange: (value: ScopeFormValues) => void;
  disabled?: boolean;
}

export default function CascadingScopeSelector({
  departments,
  value,
  onChange,
  disabled = false,
}: CascadingScopeSelectorProps) {
  // Normalize value arrays in case legacy or undefined fields exist
  const selectedDeptIds = useMemo(() => value.departmentIds || [], [value.departmentIds]);
  const selectedCourseIds = useMemo(() => value.courseIds || [], [value.courseIds]);
  const selectedSemIds = useMemo(() => value.semesterIds || [], [value.semesterIds]);
  const selectedSecIds = useMemo(() => value.sectionIds || [], [value.sectionIds]);

  // ── 1. Calculate Available Options at Each Level ──

  // Departments List
  const departmentOptions: DropdownItem[] = useMemo(() => {
    return departments.map((d) => ({
      id: d.id,
      name: d.name,
    }));
  }, [departments]);

  // Courses List: Belongs to any of the selected departments
  const availableCourses: Array<AcademicCourseOption & { deptName: string }> = useMemo(() => {
    if (selectedDeptIds.length === 0) return [];

    const activeDepts = departments.filter((d) => selectedDeptIds.includes(d.id));
    const courses: Array<AcademicCourseOption & { deptName: string }> = [];

    for (const d of activeDepts) {
      for (const c of d.courses || []) {
        courses.push({
          ...c,
          deptName: d.name,
        });
      }
    }
    return courses;
  }, [departments, selectedDeptIds]);

  const courseOptions: DropdownItem[] = useMemo(() => {
    return availableCourses.map((c) => ({
      id: c.id,
      name: c.name,
      subtitle: selectedDeptIds.length > 1 ? c.deptName : undefined,
    }));
  }, [availableCourses, selectedDeptIds.length]);

  // Semesters List: Belongs to any of the selected courses
  const availableSemesters: Array<AcademicSemesterOption & { courseName: string }> = useMemo(() => {
    if (selectedCourseIds.length === 0 || availableCourses.length === 0) return [];

    const activeCourses = availableCourses.filter((c) => selectedCourseIds.includes(c.id));
    const semesters: Array<AcademicSemesterOption & { courseName: string }> = [];

    for (const c of activeCourses) {
      for (const s of c.semesters || []) {
        semesters.push({
          ...s,
          courseName: c.name,
        });
      }
    }
    return semesters;
  }, [availableCourses, selectedCourseIds]);

  const semesterOptions: DropdownItem[] = useMemo(() => {
    return availableSemesters.map((s) => ({
      id: s.id,
      name: s.name,
      subtitle: selectedCourseIds.length > 1 ? s.courseName : undefined,
    }));
  }, [availableSemesters, selectedCourseIds.length]);

  // Sections List: Belongs to any of the selected semesters
  const availableSections: Array<AcademicSectionOption & { semName: string }> = useMemo(() => {
    if (selectedSemIds.length === 0 || availableSemesters.length === 0) return [];

    const activeSemesters = availableSemesters.filter((s) => selectedSemIds.includes(s.id));
    const sections: Array<AcademicSectionOption & { semName: string }> = [];

    for (const s of activeSemesters) {
      for (const sec of s.sections || []) {
        sections.push({
          ...sec,
          semName: s.name,
        });
      }
    }
    return sections;
  }, [availableSemesters, selectedSemIds]);

  const sectionOptions: DropdownItem[] = useMemo(() => {
    return availableSections.map((sec) => ({
      id: sec.id,
      name: `Section ${sec.name}`,
      subtitle: selectedSemIds.length > 1 ? sec.semName : undefined,
    }));
  }, [availableSections, selectedSemIds.length]);

  // ── 2. Locking / Disabling Rules ──
  const isCourseDisabled = disabled || selectedDeptIds.length === 0;
  const isSemesterDisabled = disabled || isCourseDisabled || selectedCourseIds.length === 0;
  const isSectionDisabled = disabled || isSemesterDisabled || selectedSemIds.length === 0;

  // ── 3. Cascading Handlers (With Automatic Child Pruning) ──

  const handleDepartmentsChange = (newDeptIds: string[]) => {
    const newDeptNames = newDeptIds
      .map((id) => departments.find((d) => d.id === id)?.name)
      .filter(Boolean) as string[];

    if (newDeptIds.length === 0) {
      // Department = All -> scope is COLLEGE_WIDE; lock and reset all children
      onChange({
        departmentIds: [],
        departmentNames: [],
        courseIds: [],
        courseNames: [],
        semesterIds: [],
        semesterNames: [],
        sectionIds: [],
        sectionNames: [],
      });
      return;
    }

    // Determine new valid courses under the new departments
    const validCourses = departments
      .filter((d) => newDeptIds.includes(d.id))
      .flatMap((d) => d.courses || []);
    const validCourseIds = new Set(validCourses.map((c) => c.id));

    // Prune invalid courses
    const prunedCourseIds = selectedCourseIds.filter((id) => validCourseIds.has(id));
    const prunedCourseNames = prunedCourseIds
      .map((id) => validCourses.find((c) => c.id === id)?.name)
      .filter(Boolean) as string[];

    // Determine new valid semesters
    const validSemesters = validCourses
      .filter((c) => prunedCourseIds.includes(c.id))
      .flatMap((c) => c.semesters || []);
    const validSemIds = new Set(validSemesters.map((s) => s.id));

    const prunedSemIds = selectedSemIds.filter((id) => validSemIds.has(id));
    const prunedSemNames = prunedSemIds
      .map((id) => validSemesters.find((s) => s.id === id)?.name)
      .filter(Boolean) as string[];

    // Determine new valid sections
    const validSections = validSemesters
      .filter((s) => prunedSemIds.includes(s.id))
      .flatMap((s) => s.sections || []);
    const validSecIds = new Set(validSections.map((sec) => sec.id));

    const prunedSecIds = selectedSecIds.filter((id) => validSecIds.has(id));
    const prunedSecNames = prunedSecIds
      .map((id) => validSections.find((sec) => sec.id === id)?.name)
      .filter(Boolean) as string[];

    onChange({
      departmentIds: newDeptIds,
      departmentNames: newDeptNames,
      courseIds: prunedCourseIds,
      courseNames: prunedCourseNames,
      semesterIds: prunedSemIds,
      semesterNames: prunedSemNames,
      sectionIds: prunedSecIds,
      sectionNames: prunedSecNames,
    });
  };

  const handleCoursesChange = (newCourseIds: string[]) => {
    const newCourseNames = newCourseIds
      .map((id) => availableCourses.find((c) => c.id === id)?.name)
      .filter(Boolean) as string[];

    if (newCourseIds.length === 0) {
      // Course = All -> lock and reset semester & section
      onChange({
        ...value,
        courseIds: [],
        courseNames: [],
        semesterIds: [],
        semesterNames: [],
        sectionIds: [],
        sectionNames: [],
      });
      return;
    }

    // Prune invalid semesters
    const validSemesters = availableCourses
      .filter((c) => newCourseIds.includes(c.id))
      .flatMap((c) => c.semesters || []);
    const validSemIds = new Set(validSemesters.map((s) => s.id));

    const prunedSemIds = selectedSemIds.filter((id) => validSemIds.has(id));
    const prunedSemNames = prunedSemIds
      .map((id) => validSemesters.find((s) => s.id === id)?.name)
      .filter(Boolean) as string[];

    // Prune invalid sections
    const validSections = validSemesters
      .filter((s) => prunedSemIds.includes(s.id))
      .flatMap((s) => s.sections || []);
    const validSecIds = new Set(validSections.map((sec) => sec.id));

    const prunedSecIds = selectedSecIds.filter((id) => validSecIds.has(id));
    const prunedSecNames = prunedSecIds
      .map((id) => validSections.find((sec) => sec.id === id)?.name)
      .filter(Boolean) as string[];

    onChange({
      ...value,
      courseIds: newCourseIds,
      courseNames: newCourseNames,
      semesterIds: prunedSemIds,
      semesterNames: prunedSemNames,
      sectionIds: prunedSecIds,
      sectionNames: prunedSecNames,
    });
  };

  const handleSemestersChange = (newSemIds: string[]) => {
    const newSemNames = newSemIds
      .map((id) => availableSemesters.find((s) => s.id === id)?.name)
      .filter(Boolean) as string[];

    if (newSemIds.length === 0) {
      // Semester = All -> lock and reset sections
      onChange({
        ...value,
        semesterIds: [],
        semesterNames: [],
        sectionIds: [],
        sectionNames: [],
      });
      return;
    }

    // Prune invalid sections
    const validSections = availableSemesters
      .filter((s) => newSemIds.includes(s.id))
      .flatMap((s) => s.sections || []);
    const validSecIds = new Set(validSections.map((sec) => sec.id));

    const prunedSecIds = selectedSecIds.filter((id) => validSecIds.has(id));
    const prunedSecNames = prunedSecIds
      .map((id) => validSections.find((sec) => sec.id === id)?.name)
      .filter(Boolean) as string[];

    onChange({
      ...value,
      semesterIds: newSemIds,
      semesterNames: newSemNames,
      sectionIds: prunedSecIds,
      sectionNames: prunedSecNames,
    });
  };

  const handleSectionsChange = (newSecIds: string[]) => {
    const newSecNames = newSecIds
      .map((id) => availableSections.find((sec) => sec.id === id)?.name)
      .filter(Boolean) as string[];

    onChange({
      ...value,
      sectionIds: newSecIds,
      sectionNames: newSecNames,
    });
  };

  // ── 4. Scope Summary Computations ──
  const scopeSummary = useMemo(() => {
    if (selectedDeptIds.length === 0) {
      return {
        badge: "College-Wide (All Students)",
        color: "bg-blue-50 text-blue-700 border-blue-200",
        description: "Targeted to all students across the entire institution.",
      };
    }
    if (selectedCourseIds.length === 0) {
      const deptText = value.departmentNames?.join(", ") || `${selectedDeptIds.length} Depts`;
      return {
        badge: `Depts: ${deptText} — All Courses`,
        color: "bg-purple-50 text-purple-700 border-purple-200",
        description: `Visible to all courses and semesters under ${deptText}.`,
      };
    }
    if (selectedSemIds.length === 0) {
      const crsText = value.courseNames?.join(", ") || `${selectedCourseIds.length} Courses`;
      return {
        badge: `Courses: ${crsText} — All Semesters`,
        color: "bg-indigo-50 text-indigo-700 border-indigo-200",
        description: `Visible to all semesters in ${crsText}.`,
      };
    }
    if (selectedSecIds.length === 0) {
      const semText = value.semesterNames?.join(", ") || `${selectedSemIds.length} Semesters`;
      return {
        badge: `Semesters: ${semText} — All Sections`,
        color: "bg-amber-50 text-amber-700 border-amber-200",
        description: `Visible to all sections in ${semText}.`,
      };
    }
    const secText = value.sectionNames?.map((n) => `Sec ${n}`).join(", ") || `${selectedSecIds.length} Sections`;
    return {
      badge: `Specific Sections: ${secText}`,
      color: "bg-emerald-100 text-emerald-800 border-emerald-300",
      description: `Targeted exclusively to ${secText}.`,
    };
  }, [
    selectedDeptIds,
    selectedCourseIds,
    selectedSemIds,
    selectedSecIds,
    value.departmentNames,
    value.courseNames,
    value.semesterNames,
    value.sectionNames,
  ]);

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
      {/* Header with Scope Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200/80 pb-2.5">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
            Target Audience Scope (Multi-Select)
          </span>
          <p className="text-[11px] text-gray-500">
            Check multiple options at any level to broadcast across departments, courses, semesters, or sections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${scopeSummary.color}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75" />
            <span className="truncate max-w-[320px]" title={scopeSummary.badge}>
              {scopeSummary.badge}
            </span>
          </span>
        </div>
      </div>

      {/* 4 Multi-Select Dropdowns Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* ── 1. Department Multi-Select ── */}
        <MultiSelectDropdown
          label="1. Department"
          levelName="Department"
          allOptionLabel="All Departments (College-Wide)"
          selectedIds={selectedDeptIds}
          options={departmentOptions}
          onChange={handleDepartmentsChange}
          disabled={disabled}
          helperText={
            selectedDeptIds.length === 0
              ? 'Defaults to "All Departments"'
              : `${selectedDeptIds.length} dept(s) selected`
          }
        />

        {/* ── 2. Course Multi-Select ── */}
        <MultiSelectDropdown
          label="2. Course / Branch"
          levelName="Course"
          allOptionLabel="All Courses in Dept(s)"
          selectedIds={selectedCourseIds}
          options={courseOptions}
          onChange={handleCoursesChange}
          disabled={isCourseDisabled}
          disabledReason='Select Dept(s) to unlock'
          helperText={
            isCourseDisabled
              ? undefined
              : selectedCourseIds.length === 0
              ? 'Defaults to "All Courses"'
              : `${selectedCourseIds.length} course(s) selected`
          }
        />

        {/* ── 3. Semester Multi-Select ── */}
        <MultiSelectDropdown
          label="3. Semester"
          levelName="Semester"
          allOptionLabel="All Semesters in Course(s)"
          selectedIds={selectedSemIds}
          options={semesterOptions}
          onChange={handleSemestersChange}
          disabled={isSemesterDisabled}
          disabledReason='Select Course(s) to unlock'
          helperText={
            isSemesterDisabled
              ? undefined
              : selectedSemIds.length === 0
              ? 'Defaults to "All Semesters"'
              : `${selectedSemIds.length} semester(s) selected`
          }
        />

        {/* ── 4. Section Multi-Select ── */}
        <MultiSelectDropdown
          label="4. Section"
          levelName="Section"
          allOptionLabel="All Sections in Semester(s)"
          selectedIds={selectedSecIds}
          options={sectionOptions}
          onChange={handleSectionsChange}
          disabled={isSectionDisabled}
          disabledReason='Select Semester(s) to unlock'
          helperText={
            isSectionDisabled
              ? undefined
              : selectedSecIds.length === 0
              ? 'Defaults to "All Sections"'
              : `${selectedSecIds.length} section(s) selected`
          }
        />
      </div>

      {/* ── Active Filters Chips Section ── */}
      {(selectedDeptIds.length > 0 ||
        selectedCourseIds.length > 0 ||
        selectedSemIds.length > 0 ||
        selectedSecIds.length > 0) && (
        <div className="pt-2 border-t border-gray-200/60 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
              Active Targeted Filters:
            </span>
            {!disabled && (
              <button
                type="button"
                onClick={() => handleDepartmentsChange([])}
                className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                Reset to College-Wide
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Department chips */}
            {selectedDeptIds.map((id, idx) => (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700 border border-purple-200 shadow-2xs"
              >
                <span className="text-purple-400 font-normal">Dept:</span>
                <span>{value.departmentNames?.[idx] || id}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() =>
                      handleDepartmentsChange(selectedDeptIds.filter((dId) => dId !== id))
                    }
                    className="ml-0.5 text-purple-400 hover:text-red-600 font-bold"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}

            {/* Course chips */}
            {selectedCourseIds.map((id, idx) => (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 border border-indigo-200 shadow-2xs"
              >
                <span className="text-indigo-400 font-normal">Course:</span>
                <span>{value.courseNames?.[idx] || id}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCoursesChange(selectedCourseIds.filter((cId) => cId !== id))
                    }
                    className="ml-0.5 text-indigo-400 hover:text-red-600 font-bold"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}

            {/* Semester chips */}
            {selectedSemIds.map((id, idx) => (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200 shadow-2xs"
              >
                <span className="text-amber-400 font-normal">Sem:</span>
                <span>{value.semesterNames?.[idx] || id}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSemestersChange(selectedSemIds.filter((sId) => sId !== id))
                    }
                    className="ml-0.5 text-amber-400 hover:text-red-600 font-bold"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}

            {/* Section chips */}
            {selectedSecIds.map((id, idx) => (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200 shadow-2xs"
              >
                <span className="text-emerald-400 font-normal">Sec:</span>
                <span>{value.sectionNames?.[idx] || id}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSectionsChange(selectedSecIds.filter((secId) => secId !== id))
                    }
                    className="ml-0.5 text-emerald-400 hover:text-red-600 font-bold"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
