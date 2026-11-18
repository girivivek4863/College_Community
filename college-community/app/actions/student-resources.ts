"use server";

import { dbConnect } from "@/lib/db/connect";
import Resource, { ResourceType } from "@/models/Resource";
import { buildStudentScopeFilter } from "@/lib/audience";

export interface StudentResourceItem {
  id: string;
  title: string;
  resourceType: ResourceType;
  fileUrl: string;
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
  departmentId?: string | null;
  courseId?: string | null;
  semesterId?: string | null;
  sectionId?: string | null;
  branch?: string;
  semester?: string;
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
    conditions.push({
      targetCohort: { $regex: new RegExp(`^${trimmedBranch}$`, "i") },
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
    await dbConnect();

    const query: any = buildCompositeResourceFilter(options);

    if (options?.type && options.type.toLowerCase() !== "all") {
      query.resourceType = options.type;
    }

    const docs = await Resource.find(query).sort({ createdAt: -1 }).lean();

    return docs.map((d: any) => ({
      id: d._id.toString(),
      title: d.title,
      resourceType: d.resourceType as ResourceType,
      fileUrl: d.fileUrl,
      targetCohort: d.targetCohort || "all",
      createdAt: d.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("[Student Resources] Error fetching resources:", error);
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

