import type { TargetScope, TargetScopeType } from "@/types/audience";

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

// ─── Helper: Build a Mongo $or query from a student's known IDs ───────────────

/**
 * Given a student's known hierarchy IDs, builds a MongoDB $or filter array that matches
 * targetScope documents addressed to them (including multi-select across all levels and "All Students" / college-wide).
 */
export function buildStudentScopeFilter(student: {
  departmentId?: string | null;
  courseId?: string | null;
  semesterId?: string | null;
  sectionId?: string | null;
}) {
  const conditions: any[] = [
    // 1. College-wide matches everyone
    { "targetScope.type": "COLLEGE_WIDE" },
    { targetCohort: "all" },
    { targetCohort: { $exists: false } },
    { targetCohort: "" },
  ];

  // 2. Department-wide scope (specific department(s), but courses = All)
  if (student.departmentId) {
    conditions.push({
      $and: [
        {
          $or: [
            { "targetScope.departmentIds": student.departmentId },
            { "targetScope.departmentId": student.departmentId },
          ],
        },
        {
          $or: [
            { "targetScope.courseIds": { $size: 0 } },
            { "targetScope.courseIds": { $exists: false } },
            { "targetScope.courseId": null },
            { "targetScope.courseId": { $exists: false } },
          ],
        },
      ],
    });
  }

  // 3. Course-wide scope (specific course(s), but semesters = All)
  if (student.courseId) {
    conditions.push({
      $and: [
        {
          $or: [
            { "targetScope.departmentIds": { $size: 0 } },
            { "targetScope.departmentIds": { $exists: false } },
            { "targetScope.departmentIds": student.departmentId },
            { "targetScope.departmentId": student.departmentId },
          ],
        },
        {
          $or: [
            { "targetScope.courseIds": student.courseId },
            { "targetScope.courseId": student.courseId },
          ],
        },
        {
          $or: [
            { "targetScope.semesterIds": { $size: 0 } },
            { "targetScope.semesterIds": { $exists: false } },
          ],
        },
      ],
    });
  }

  // 4. Semester-wide scope (specific semester(s), but sections = All)
  if (student.semesterId) {
    conditions.push({
      $and: [
        {
          $or: [
            { "targetScope.departmentIds": { $size: 0 } },
            { "targetScope.departmentIds": { $exists: false } },
            { "targetScope.departmentIds": student.departmentId },
            { "targetScope.departmentId": student.departmentId },
          ],
        },
        {
          $or: [
            { "targetScope.courseIds": { $size: 0 } },
            { "targetScope.courseIds": { $exists: false } },
            { "targetScope.courseIds": student.courseId },
            { "targetScope.courseId": student.courseId },
          ],
        },
        {
          "targetScope.semesterIds": student.semesterId,
        },
        {
          $or: [
            { "targetScope.sectionIds": { $size: 0 } },
            { "targetScope.sectionIds": { $exists: false } },
            { "targetScope.sectionId": null },
            { "targetScope.sectionId": { $exists: false } },
          ],
        },
      ],
    });
  }

  // 5. Specific section(s)
  if (student.sectionId) {
    conditions.push({
      $or: [
        { "targetScope.sectionIds": student.sectionId },
        { "targetScope.sectionId": student.sectionId },
      ],
    });
  }

  return conditions;
}
