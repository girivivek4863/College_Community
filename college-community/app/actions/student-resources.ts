"use server";

import { dbConnect } from "@/lib/db/connect";
import { verifyStudentAccess } from "@/lib/student-access";
import Resource, { ResourceType, ExamTerm } from "@/models/Resource";
import { buildStudentScopeFilter } from "@/lib/audience";

export interface StudentResourceItem {
  id: string;
  title: string;
  resourceType: ResourceType;
  fileUrl: string;
  subjectName?: string;
  examTerm?: ExamTerm | null;
  targetCohort: string;
  createdAt: string;
}

export interface ResourceCounts {
  Syllabus: number;
  "Academic Calendar": number;
  Notes: number;
  PYQ: number;
  total: number;
}

export interface StudentResourceFilterOptions {
  type?: string;
  subjectName?: string;
  examTerm?: ExamTerm;
  departmentId?: string | null;
  courseId?: string | null;
  semesterId?: string | null;
  sectionId?: string | null;
  branch?: string;
  semester?: string;
}

export interface SubjectFolderItem {
  subjectName: string;
  totalCount: number;
  midCount: number;
  endCount: number;
}

/**
 * Builds a Mongo query matching either targetScope hierarchy or legacy targetCohort.
 */
function buildCompositeResourceFilter(options?: StudentResourceFilterOptions) {
  const conditions = buildStudentScopeFilter({
    departmentId: options?.departmentId,
    courseId: options?.courseId,
    semesterId: options?.semesterId,
    sectionId: options?.sectionId,
  });

  const branch = options?.branch;
  const semester = options?.semester;

  if (branch && branch.trim()) {
    const trimmedBranch = branch.trim();
    // Inclusive regex: matches "CSE", "BTech › CSE", or "BTech › CSE — All Semesters"
    conditions.push({
      targetCohort: { $regex: new RegExp(trimmedBranch, "i") },
    });

    if (semester && semester.trim()) {
      const trimmedSem = semester.trim();
      conditions.push({
        targetCohort: {
          $regex: new RegExp(`${trimmedBranch}.*${trimmedSem}|${trimmedSem}.*${trimmedBranch}`, "i"),
        },
      });
      conditions.push({
        targetCohort: { $regex: new RegExp(`^${trimmedSem}$`, "i") },
      });
    }
  }

  return { $or: conditions };
}

/**
 * Fetches academic resources matching the student's cohort, optionally filtered by type.
 */
export async function getStudentResources(
  options?: StudentResourceFilterOptions
): Promise<StudentResourceItem[]> {
  try {
    const access = await verifyStudentAccess();
    if (!access.ok && access.reason === "blocked") {
      return [];
    }
    await dbConnect();

    const query: any = buildCompositeResourceFilter(options);

    if (options?.type && options.type.toLowerCase() !== "all") {
      query.resourceType = options.type;
    }

    if (options?.subjectName && options.subjectName.trim()) {
      query.subjectName = options.subjectName.trim();
    }

    if (options?.examTerm) {
      query.examTerm = options.examTerm;
    }

    const docs = await Resource.find(query).sort({ createdAt: -1 }).lean();

    return docs.map((d: any) => ({
      id: d._id.toString(),
      title: d.title,
      resourceType: d.resourceType as ResourceType,
      fileUrl: d.fileUrl,
      subjectName: d.subjectName || "",
      examTerm: (d.examTerm as ExamTerm) || null,
      targetCohort: d.targetCohort || "all",
      createdAt: d.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("[Student Resources] Error fetching resources:", error);
    return [];
  }
}

/**
 * Returns distinct subjects and document counts for Notes or PYQs.
 */
export async function getStudentSubjectFolders(
  options: StudentResourceFilterOptions,
  resourceType: "Notes" | "PYQ"
): Promise<SubjectFolderItem[]> {
  try {
    const access = await verifyStudentAccess();
    if (!access.ok && access.reason === "blocked") {
      return [];
    }
    await dbConnect();
    const query: any = buildCompositeResourceFilter(options);
    query.resourceType = resourceType;

    const docs = await Resource.find(query, "subjectName examTerm").lean();
    const folderMap = new Map<string, { total: number; mid: number; end: number }>();

    docs.forEach((doc: any) => {
      const subject = (doc.subjectName || "").trim();
      if (!subject) return; // Skip documents without subject so no false "General" folder is created
      const current = folderMap.get(subject) || { total: 0, mid: 0, end: 0 };
      current.total += 1;
      if (doc.examTerm === "Mid") current.mid += 1;
      if (doc.examTerm === "End") current.end += 1;
      folderMap.set(subject, current);
    });

    return Array.from(folderMap.entries())
      .map(([subjectName, stats]) => ({
        subjectName,
        totalCount: stats.total,
        midCount: stats.mid,
        endCount: stats.end,
      }))
      .sort((a, b) => a.subjectName.localeCompare(b.subjectName));
  } catch (error) {
    console.error("[Student Resources] Error fetching subject folders:", error);
    return [];
  }
}

/**
 * Fetches resource counts per category for the Quick Actions widget cards.
 */
export async function getStudentResourceCounts(
  optionsOrBranch?: string | StudentResourceFilterOptions,
  legacySemester?: string
): Promise<ResourceCounts> {
  const counts: ResourceCounts = {
    Syllabus: 0,
    "Academic Calendar": 0,
    Notes: 0,
    PYQ: 0,
    total: 0,
  };

  try {
    const access = await verifyStudentAccess();
    if (!access.ok && access.reason === "blocked") {
      return counts;
    }
    await dbConnect();

    let options: StudentResourceFilterOptions;
    if (typeof optionsOrBranch === "string") {
      options = { branch: optionsOrBranch, semester: legacySemester };
    } else {
      options = optionsOrBranch || {};
    }

    const query = buildCompositeResourceFilter(options);
    const docs = await Resource.find(query, "resourceType").lean();

    docs.forEach((doc: any) => {
      const type = doc.resourceType as ResourceType;
      if (counts[type] !== undefined) {
        counts[type]++;
        counts.total++;
      }
    });

    return counts;
  } catch (error) {
    console.error("[Student Resources] Error fetching counts:", error);
    return counts;
  }
}

