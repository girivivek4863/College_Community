"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Announcement, { AnnouncementType } from "@/models/Announcement";
import Banner from "@/models/Banner";
import mongoose from "mongoose";

// ─── Security Check Helper ────────────────────────────────────────────────────

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;

  if (!token) {
    throw new Error("Unauthorized: Admin authentication required.");
  }

  try {
    const payload = await verifyAdminJwt(token);
    return payload;
  } catch {
    throw new Error("Unauthorized: Invalid or expired admin session.");
  }
}

// ─── ANNOUNCEMENT ACTIONS ─────────────────────────────────────────────────────

export interface AnnouncementFormData {
  title: string;
  description: string;
  type: AnnouncementType;
  targetCohort?: string;
}

export async function getAdminAnnouncements() {
  await requireAdmin();
  await dbConnect();

  const items = await Announcement.find().sort({ createdAt: -1 }).lean();

  return items.map((doc: any) => ({
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    type: doc.type as AnnouncementType,
    targetCohort: doc.targetCohort || "all",
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }));
}

export async function createAnnouncement(data: AnnouncementFormData) {
  await requireAdmin();

  if (!data.title?.trim()) {
    return { success: false, message: "Announcement title is required." };
  }
  if (!data.description?.trim()) {
    return { success: false, message: "Announcement description is required." };
  }

  const validTypes: AnnouncementType[] = ["Urgent", "Exam", "Event", "General"];
  if (!validTypes.includes(data.type)) {
    return { success: false, message: "Invalid announcement type selected." };
  }

  try {
    await dbConnect();
    const created = await Announcement.create({
      title: data.title.trim(),
      description: data.description.trim(),
      type: data.type,
      targetCohort: data.targetCohort?.trim() || "all",
    });

    revalidatePath("/admin/content-management");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: "Announcement published successfully.",
      id: created._id.toString(),
    };
  } catch (error: any) {
    console.error("[Admin Announcement] Create error:", error);
    return { success: false, message: error?.message || "Failed to create announcement." };
  }
}

export async function updateAnnouncement(id: string, data: AnnouncementFormData) {
  await requireAdmin();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid announcement ID." };
  }
  if (!data.title?.trim() || !data.description?.trim()) {
    return { success: false, message: "Title and description are required." };
  }

  try {
    await dbConnect();
    const updated = await Announcement.findByIdAndUpdate(
      id,
      {
        title: data.title.trim(),
        description: data.description.trim(),
        type: data.type,
        targetCohort: data.targetCohort?.trim() || "all",
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return { success: false, message: "Announcement not found." };
    }

    revalidatePath("/admin/content-management");
    revalidatePath("/dashboard");

    return { success: true, message: "Announcement updated successfully." };
  } catch (error: any) {
    console.error("[Admin Announcement] Update error:", error);
    return { success: false, message: error?.message || "Failed to update announcement." };
  }
}

export async function deleteAnnouncement(id: string) {
  await requireAdmin();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid announcement ID." };
  }

  try {
    await dbConnect();
    const deleted = await Announcement.findByIdAndDelete(id);

    if (!deleted) {
      return { success: false, message: "Announcement not found." };
    }

    revalidatePath("/admin/content-management");
    revalidatePath("/dashboard");

    return { success: true, message: "Announcement deleted successfully." };
  } catch (error: any) {
    console.error("[Admin Announcement] Delete error:", error);
    return { success: false, message: error?.message || "Failed to delete announcement." };
  }
}

// ─── BANNER ACTIONS ───────────────────────────────────────────────────────────

export interface BannerFormData {
  imageUrl: string;
  altText: string;
  redirectLink?: string;
  isActive?: boolean;
}

export async function getAdminBanners() {
  await requireAdmin();
  await dbConnect();

  const items = await Banner.find().sort({ createdAt: -1 }).lean();

  return items.map((doc: any) => ({
    id: doc._id.toString(),
    imageUrl: doc.imageUrl,
    altText: doc.altText,
    redirectLink: doc.redirectLink || "",
    isActive: !!doc.isActive,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }));
}

export async function createBanner(data: BannerFormData) {
  await requireAdmin();

  if (!data.imageUrl?.trim()) {
    return { success: false, message: "Banner image URL is required." };
  }
  if (!data.altText?.trim()) {
    return { success: false, message: "Banner alt text is required for accessibility." };
  }

  try {
    await dbConnect();
    const created = await Banner.create({
      imageUrl: data.imageUrl.trim(),
      altText: data.altText.trim(),
      redirectLink: data.redirectLink?.trim() || "",
      isActive: data.isActive !== undefined ? data.isActive : true,
    });

    revalidatePath("/admin/content-management");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: "Banner created successfully.",
      id: created._id.toString(),
    };
  } catch (error: any) {
    console.error("[Admin Banner] Create error:", error);
    return { success: false, message: error?.message || "Failed to create banner." };
  }
}

export async function updateBanner(id: string, data: BannerFormData) {
  await requireAdmin();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid banner ID." };
  }
  if (!data.imageUrl?.trim() || !data.altText?.trim()) {
    return { success: false, message: "Image URL and alt text are required." };
  }

  try {
    await dbConnect();
    const updated = await Banner.findByIdAndUpdate(
      id,
      {
        imageUrl: data.imageUrl.trim(),
        altText: data.altText.trim(),
        redirectLink: data.redirectLink?.trim() || "",
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return { success: false, message: "Banner not found." };
    }

    revalidatePath("/admin/content-management");
    revalidatePath("/dashboard");

    return { success: true, message: "Banner updated successfully." };
  } catch (error: any) {
    console.error("[Admin Banner] Update error:", error);
    return { success: false, message: error?.message || "Failed to update banner." };
  }
}

export async function toggleBannerStatus(id: string) {
  await requireAdmin();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid banner ID." };
  }

  try {
    await dbConnect();
    const banner = await Banner.findById(id);

    if (!banner) {
      return { success: false, message: "Banner not found." };
    }

    banner.isActive = !banner.isActive;
    await banner.save();

    revalidatePath("/admin/content-management");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: `Banner ${banner.isActive ? "activated" : "deactivated"} successfully.`,
      isActive: banner.isActive,
    };
  } catch (error: any) {
    console.error("[Admin Banner] Toggle status error:", error);
    return { success: false, message: error?.message || "Failed to toggle banner status." };
  }
}

export async function deleteBanner(id: string) {
  await requireAdmin();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid banner ID." };
  }

  try {
    await dbConnect();
    const deleted = await Banner.findByIdAndDelete(id);

    if (!deleted) {
      return { success: false, message: "Banner not found." };
    }

    revalidatePath("/admin/content-management");
    revalidatePath("/dashboard");

    return { success: true, message: "Banner deleted successfully." };
  } catch (error: any) {
    console.error("[Admin Banner] Delete error:", error);
    return { success: false, message: error?.message || "Failed to delete banner." };
  }
}

