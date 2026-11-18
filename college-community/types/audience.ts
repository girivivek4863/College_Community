// ─── Target Scope Types ───────────────────────────────────────────────────────
// Used by Announcement and Resource models to describe targeting precision.

export type TargetScopeType =
  | "COLLEGE_WIDE"       // Department = All → everyone
  | "DEPARTMENT_WIDE"    // Specific dept, Course = All
  | "COURSE_WIDE"        // Specific dept + course, Semester = All
  | "MULTI_SEMESTER"     // Multiple semesters selected, Section = All
  | "SEMESTER_WIDE"      // One semester, Section = All
  | "SPECIFIC_SECTION";  // Most specific: one semester + one section

// A flat human-readable label built for the audience column in admin tables
// e.g. "BTech › CSE › Semester 3 & 5"
export type TargetScopeLabel = string;

export interface TargetScope {
  type: TargetScopeType;

  // Multi-select ObjectId strings across all levels
  departmentIds?: string[];      // empty = "All departments" (COLLEGE_WIDE)
  courseIds?: string[];          // empty = "All courses in selected depts"
  semesterIds?: string[];        // empty = "All semesters in selected courses"
  sectionIds?: string[];         // empty = "All sections in selected semesters"

  // Human-readable denormalized copies
  departmentNames?: string[];
  courseNames?: string[];
  semesterNames?: string[];
  sectionNames?: string[];

  // Backward-compat single fields
  departmentId?: string;
  courseId?: string;
  sectionId?: string;
  departmentName?: string;
  courseName?: string;
  sectionName?: string;

  /** Computed display label stored at save time for the admin table */
  label: string;
}

// ─── UI-facing academic tree shape (returned by the new server action) ─────────

export interface AcademicDeptOption {
  id: string;
  name: string;
  courses: AcademicCourseOption[];
}

export interface AcademicCourseOption {
  id: string;
  name: string;
  departmentId: string;
  semesters: AcademicSemesterOption[];
}

export interface AcademicSemesterOption {
  id: string;
  name: string;
  courseId: string;
  sections: AcademicSectionOption[];
}

export interface AcademicSectionOption {
  id: string;
  name: string;
  semesterId: string;
}
