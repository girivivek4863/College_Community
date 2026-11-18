import type { TargetScope, TargetScopeType } from "@/types/audience";
import mongoose from "mongoose";

// ─── Scope Form Values (Used by CascadingScopeSelector UI) ────────────────────

export interface ScopeFormValues {
  // Multi-select arrays for all 4 levels
  departmentIds: string[];       // empty = "All Departments" (College-Wide)
  departmentNames: string[];
  courseIds: string[];           // empty = "All Courses"
  courseNames: string[];
  semesterIds: string[];         // empty = "All Semesters"
  semesterNames: string[];
  sectionIds: string[];          // empty = "All Sections"
  sectionNames: string[];

  // Backward-compat single fields (optional)
  departmentId?: string | null;
  departmentName?: string;
  courseId?: string | null;
  courseName?: string;
  sectionId?: string | null;
  sectionName?: string;
}

// ─── Helper: build a TargetScope from raw form values ────────────────────────

export function buildTargetScope(v: ScopeFormValues): TargetScope {
  // Ensure arrays exist
  const deptIds = v.departmentIds || (v.departmentId ? [v.departmentId] : []);
  const deptNames = v.departmentNames || (v.departmentName ? [v.departmentName] : []);
  const courseIds = v.courseIds || (v.courseId ? [v.courseId] : []);
  const courseNames = v.courseNames || (v.courseName ? [v.courseName] : []);
  const semIds = v.semesterIds || [];
  const semNames = v.semesterNames || [];
  const secIds = v.sectionIds || (v.sectionId ? [v.sectionId] : []);
  const secNames = v.sectionNames || (v.sectionName ? [v.sectionName] : []);

  // Determine scope type
  let scopeType: TargetScopeType;

  if (deptIds.length === 0) {
    scopeType = "COLLEGE_WIDE";
  } else if (courseIds.length === 0) {
    scopeType = "DEPARTMENT_WIDE";
  } else if (semIds.length === 0) {
    scopeType = "COURSE_WIDE";
  } else if (secIds.length === 0) {
    scopeType = semIds.length > 1 ? "MULTI_SEMESTER" : "SEMESTER_WIDE";
  } else {
    scopeType = "SPECIFIC_SECTION";
  }

  // Build human label
  let label = "All Students";
  if (scopeType === "DEPARTMENT_WIDE") {
    label = `${deptNames.join(", ")} — All Courses`;
  } else if (scopeType === "COURSE_WIDE") {
    label = `${deptNames.join(", ")} › ${courseNames.join(", ")} — All Semesters`;
  } else if (scopeType === "MULTI_SEMESTER" || scopeType === "SEMESTER_WIDE") {
    label = `${deptNames.join(", ")} › ${courseNames.join(", ")} › ${semNames.join(" & ")} — All Sections`;
  } else if (scopeType === "SPECIFIC_SECTION") {
    label = `${deptNames.join(", ")} › ${courseNames.join(", ")} › ${semNames.join(" & ")} › Section ${secNames.join(", ")}`;
  }

  return {
    type: scopeType,
    departmentIds: deptIds.length > 0 ? deptIds : undefined,
    courseIds: courseIds.length > 0 ? courseIds : undefined,
    semesterIds: semIds.length > 0 ? semIds : undefined,
    sectionIds: secIds.length > 0 ? secIds : undefined,

    departmentNames: deptNames.length > 0 ? deptNames : undefined,
    courseNames: courseNames.length > 0 ? courseNames : undefined,
    semesterNames: semNames.length > 0 ? semNames : undefined,
    sectionNames: secNames.length > 0 ? secNames : undefined,

    // Backward-compat single values
    departmentId: deptIds[0] || undefined,
    courseId: courseIds[0] || undefined,
    sectionId: secIds[0] || undefined,
    departmentName: deptNames[0] || undefined,
    courseName: courseNames[0] || undefined,
    sectionName: secNames[0] || undefined,

    label,
  };
}

// ─── Helper: Normalize IDs into both String and ObjectId ─────────────────────

function toQueryValues(id?: string | null): (string | mongoose.Types.ObjectId)[] {
  if (!id) return [];
  const str = id.toString().trim();
  if (!str) return [];
  if (mongoose.Types.ObjectId.isValid(str)) {
    return [str, new mongoose.Types.ObjectId(str)];
  }
  return [str];
}

// ─── Helper: Build a Mongo $or query from a student's known IDs ───────────────

/**
 * Given a student's known hierarchy IDs, builds an inclusive MongoDB $or filter array.
 * A document is visible to the student if:
 * 1. It is college-wide (targetScope.type === 'COLLEGE_WIDE' or targetCohort === 'all').
 * 2. OR it satisfies the inclusive hierarchy:
 *    - Department: empty/missing ("All Departments") OR contains student's departmentId
 *    - AND Course: empty/missing ("All Courses") OR contains student's courseId
 *    - AND Semester: empty/missing ("All Semesters") OR contains student's semesterId
 *    - AND Section: empty/missing ("All Sections") OR contains student's sectionId
 */
export function buildStudentScopeFilter(student: {
  departmentId?: string | null;
  courseId?: string | null;
  semesterId?: string | null;
  sectionId?: string | null;
}) {
  const deptValues = toQueryValues(student.departmentId);
  const courseValues = toQueryValues(student.courseId);
  const semValues = toQueryValues(student.semesterId);
  const secValues = toQueryValues(student.sectionId);

  const conditions: any[] = [
    // 1. College-wide matches everyone
    { "targetScope.type": "COLLEGE_WIDE" },
    { targetCohort: "all" },
    { targetCohort: { $exists: false } },
    { targetCohort: "" },
  ];

  // 2. Inclusive Hierarchical matching:
  // At every level, an empty array or missing field means "All" (unlocked/inclusive for that level).
  const andClauses: any[] = [];

  // Department Level: Empty/missing = All Departments, or includes student's department
  if (deptValues.length > 0) {
    andClauses.push({
      $or: [
        { "targetScope.departmentIds": { $size: 0 } },
        { "targetScope.departmentIds": { $exists: false } },
        { "targetScope.departmentIds": { $in: deptValues } },
        { "targetScope.departmentId": { $in: deptValues } },
        { "targetScope.departmentId": null },
        { "targetScope.departmentId": { $exists: false } },
      ],
    });
  }

  // Course Level: Empty/missing = All Courses under the department, or includes student's course
  if (courseValues.length > 0) {
    andClauses.push({
      $or: [
        { "targetScope.courseIds": { $size: 0 } },
        { "targetScope.courseIds": { $exists: false } },
        { "targetScope.courseIds": { $in: courseValues } },
        { "targetScope.courseId": { $in: courseValues } },
        { "targetScope.courseId": null },
        { "targetScope.courseId": { $exists: false } },
      ],
    });
  }

  // Semester Level: Empty/missing = All Semesters under the course, or includes student's semester
  if (semValues.length > 0) {
    andClauses.push({
      $or: [
        { "targetScope.semesterIds": { $size: 0 } },
        { "targetScope.semesterIds": { $exists: false } },
        { "targetScope.semesterIds": { $in: semValues } },
      ],
    });
  }

  // Section Level: Empty/missing = All Sections under the semester, or includes student's section
  if (secValues.length > 0) {
    andClauses.push({
      $or: [
        { "targetScope.sectionIds": { $size: 0 } },
        { "targetScope.sectionIds": { $exists: false } },
        { "targetScope.sectionIds": { $in: secValues } },
        { "targetScope.sectionId": { $in: secValues } },
        { "targetScope.sectionId": null },
        { "targetScope.sectionId": { $exists: false } },
      ],
    });
  }

  if (andClauses.length > 0) {
    conditions.push({ $and: andClauses });
  }

  return conditions;
}
