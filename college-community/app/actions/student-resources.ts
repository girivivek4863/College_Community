"use server";

import { dbConnect } from "@/lib/db/connect";
import Resource, { ResourceType } from "@/models/Resource";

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

/**
 * Builds a Mongo cohort filter matching "all" or the student's branch/semester.
 */
function buildCohortFilter(branch?: string, semester?: string) {
  const cohortConditions: any[] = [
    { targetCohort: "all" },
    { targetCohort: { $exists: false } },
    { targetCohort: "" },
  ];

  if (branch && branch.trim()) {
    const trimmedBranch = branch.trim();
    cohortConditions.push({
      targetCohort: { $regex: new RegExp(`^${trimmedBranch}$`, "i") },
    });

    if (semester && semester.trim()) {
      const trimmedSem = semester.trim();
      cohortConditions.push({
        targetCohort: {
          $regex: new RegExp(`${trimmedBranch}.*${trimmedSem}|${trimmedSem}.*${trimmedBranch}`, "i"),
        },
      });
      cohortConditions.push({
        targetCohort: { $regex: new RegExp(`^${trimmedSem}$`, "i") },
      });
    }
  }

  return { $or: cohortConditions };
}

/**
 * Fetches academic resources matching the student's cohort, optionally filtered by type.
 */
export async function getStudentResources(options?: {
  type?: string;
  branch?: string;
  semester?: string;
}): Promise<StudentResourceItem[]> {
  try {
    await dbConnect();

    const query: any = buildCohortFilter(options?.branch, options?.semester);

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
  branch?: string,
  semester?: string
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

    const query = buildCohortFilter(branch, semester);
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

