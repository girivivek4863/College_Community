"use server";

import { dbConnect } from "@/lib/db/connect";
import { verifyStudentAccess } from "@/lib/student-access";
import Announcement, { AnnouncementType } from "@/models/Announcement";
import Banner from "@/models/Banner";
import { buildStudentScopeFilter } from "@/lib/audience";

export interface StudentBanner {
  id: string;
  imageUrl: string;
  altText: string;
  redirectLink?: string;
}

export interface StudentAnnouncementFilter {
  departmentId?: string | null;
  courseId?: string | null;
  semesterId?: string | null;
  sectionId?: string | null;
  cohort?: string | null;
}

export interface StudentAnnouncement {
  id: string;
  title: string;
  description: string;
  type: AnnouncementType;
  targetCohort?: string;
  createdAt: string;
}

/**
 * Fetches all active banners for the student carousel.
 */
export async function getActiveBanners(): Promise<StudentBanner[]> {
  try {
    const access = await verifyStudentAccess();
    if (!access.ok && access.reason === "blocked") {
      return [];
    }
    await dbConnect();
    const banners = await Banner.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();

    return banners.map((b: any) => ({
      id: b._id.toString(),
      imageUrl: b.imageUrl,
      altText: b.altText,
      redirectLink: b.redirectLink || "",
    }));
  } catch (error) {
    console.error("[Student Content] Error fetching active banners:", error);
    return [];
  }
}

/**
 * Fetches the top 5 most recent announcements matching the student's cohort/scope or global ("all").
 */
export async function getStudentAnnouncements(
  filterOrCohort?: string | StudentAnnouncementFilter
): Promise<StudentAnnouncement[]> {
  try {
    const access = await verifyStudentAccess();
    if (!access.ok && access.reason === "blocked") {
      return [];
    }
    await dbConnect();

    let query: any = {};

    if (typeof filterOrCohort === "string") {
      const cohort = filterOrCohort.trim();
      if (cohort && cohort.toLowerCase() !== "all") {
        query.$or = [
          { "targetScope.type": "COLLEGE_WIDE" },
          { targetCohort: "all" },
          { targetCohort: { $exists: false } },
          { targetCohort: "" },
          { targetCohort: { $regex: new RegExp(`^${cohort}$`, "i") } },
        ];
      }
    } else if (filterOrCohort && typeof filterOrCohort === "object") {
      const scopeConditions = buildStudentScopeFilter({
        departmentId: filterOrCohort.departmentId,
        courseId: filterOrCohort.courseId,
        semesterId: filterOrCohort.semesterId,
        sectionId: filterOrCohort.sectionId,
      });

      if (filterOrCohort.cohort && filterOrCohort.cohort.trim()) {
        const trimmed = filterOrCohort.cohort.trim();
        scopeConditions.push({
          targetCohort: { $regex: new RegExp(`^${trimmed}$`, "i") },
        });
      }

      query.$or = scopeConditions;
    }

    const announcements = await Announcement.find(query)
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return announcements.map((a: any) => ({
      id: a._id.toString(),
      title: a.title,
      description: a.description,
      type: a.type as AnnouncementType,
      targetCohort: a.targetCohort,
      createdAt: a.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("[Student Content] Error fetching student announcements:", error);
    return [];
  }
}

