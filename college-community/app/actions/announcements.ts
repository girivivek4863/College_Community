"use server";

import { dbConnect } from "@/lib/db/connect";
import Announcement, { AnnouncementType } from "@/models/Announcement";
import Banner from "@/models/Banner";

export interface StudentBanner {
  id: string;
  imageUrl: string;
  altText: string;
  redirectLink?: string;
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
 * Fetches the top 5 most recent announcements matching the student's cohort or global ("all").
 */
export async function getStudentAnnouncements(
  cohort?: string
): Promise<StudentAnnouncement[]> {
  try {
    await dbConnect();

    const query: any = {};

    if (cohort && cohort.trim() && cohort.toLowerCase() !== "all") {
      const trimmed = cohort.trim();
      query.$or = [
        { targetCohort: "all" },
        { targetCohort: { $exists: false } },
        { targetCohort: "" },
        { targetCohort: { $regex: new RegExp(`^${trimmed}$`, "i") } },
      ];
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

