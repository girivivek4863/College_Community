"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Club from "@/models/Club";
import { CLUB_CATEGORIES, ClubCategory, ClubData, ClubFormData } from "@/types/club";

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

// ─── Admin CRUD Actions ───────────────────────────────────────────────────────

/**
 * Fetch all clubs with member counts for the admin management panel.
 */
export async function getAdminClubs(): Promise<ClubData[]> {
  await requireAdmin();
  await dbConnect();

  const clubs = await Club.find().sort({ createdAt: -1 }).lean();

  return clubs.map((c: any) => ({
    id: c._id.toString(),
    name: c.name,
    description: c.description,
    category: c.category as ClubCategory,
    bannerImageUrl: c.bannerImageUrl,
    membershipCriteria: c.membershipCriteria || "",
    memberCount: Array.isArray(c.members) ? c.members.length : 0,
    createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : new Date().toISOString(),
  }));
}

/**
 * Create a new campus club or society.
 */
export async function createClub(
  data: ClubFormData
): Promise<{ success: boolean; message: string; club?: ClubData }> {
  await requireAdmin();
  await dbConnect();

  if (!data.name?.trim()) {
    return { success: false, message: "Club name is required." };
  }

  if (!data.description?.trim()) {
    return { success: false, message: "Club description is required." };
  }

  if (!CLUB_CATEGORIES.includes(data.category)) {
    return {
      success: false,
      message: `Invalid category. Must be one of: ${CLUB_CATEGORIES.join(", ")}`,
    };
  }

  if (!data.bannerImageUrl?.trim()) {
    return { success: false, message: "Banner image URL is required." };
  }

  // Check unique name
  const existing = await Club.findOne({
    name: { $regex: new RegExp(`^${data.name.trim()}$`, "i") },
  });

  if (existing) {
    return { success: false, message: `A club named "${data.name.trim()}" already exists.` };
  }

  const newClub = await Club.create({
    name: data.name.trim(),
    description: data.description.trim(),
    category: data.category,
    bannerImageUrl: data.bannerImageUrl.trim(),
    membershipCriteria: data.membershipCriteria?.trim() || "",
    members: [],
  });

  revalidatePath("/admin/clubs");
  revalidatePath("/dashboard/clubs");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `Club "${newClub.name}" created successfully.`,
    club: {
      id: newClub._id.toString(),
      name: newClub.name,
      description: newClub.description,
      category: newClub.category as ClubCategory,
      bannerImageUrl: newClub.bannerImageUrl,
      membershipCriteria: newClub.membershipCriteria,
      memberCount: 0,
      createdAt: newClub.createdAt.toISOString(),
      updatedAt: newClub.updatedAt.toISOString(),
    },
  };
}

/**
 * Edit an existing club or society.
 */
export async function editClub(
  id: string,
  data: ClubFormData
): Promise<{ success: boolean; message: string; club?: ClubData }> {
  await requireAdmin();
  await dbConnect();

  if (!data.name?.trim()) {
    return { success: false, message: "Club name is required." };
  }

  if (!data.description?.trim()) {
    return { success: false, message: "Club description is required." };
  }

  if (!CLUB_CATEGORIES.includes(data.category)) {
    return {
      success: false,
      message: `Invalid category. Must be one of: ${CLUB_CATEGORIES.join(", ")}`,
    };
  }

  if (!data.bannerImageUrl?.trim()) {
    return { success: false, message: "Banner image URL is required." };
  }

  // Check unique name excluding self
  const duplicate = await Club.findOne({
    _id: { $ne: id },
    name: { $regex: new RegExp(`^${data.name.trim()}$`, "i") },
  });

  if (duplicate) {
    return { success: false, message: `Another club named "${data.name.trim()}" already exists.` };
  }

  const updated = await Club.findByIdAndUpdate(
    id,
    {
      name: data.name.trim(),
      description: data.description.trim(),
      category: data.category,
      bannerImageUrl: data.bannerImageUrl.trim(),
      membershipCriteria: data.membershipCriteria?.trim() || "",
    },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    return { success: false, message: "Club not found." };
  }

  revalidatePath("/admin/clubs");
  revalidatePath("/dashboard/clubs");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `Club "${updated.name}" updated successfully.`,
    club: {
      id: (updated as any)._id.toString(),
      name: updated.name,
      description: updated.description,
      category: updated.category as ClubCategory,
      bannerImageUrl: updated.bannerImageUrl,
      membershipCriteria: updated.membershipCriteria || "",
      memberCount: Array.isArray(updated.members) ? updated.members.length : 0,
      createdAt: updated.createdAt ? new Date(updated.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: updated.updatedAt ? new Date(updated.updatedAt).toISOString() : new Date().toISOString(),
    },
  };
}

/**
 * Delete a club or society by ID.
 */
export async function deleteClub(
  id: string
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const deleted = await Club.findByIdAndDelete(id);

  if (!deleted) {
    return { success: false, message: "Club not found or already deleted." };
  }

  revalidatePath("/admin/clubs");
  revalidatePath("/dashboard/clubs");
  revalidatePath("/dashboard");

  return { success: true, message: `Club "${deleted.name}" deleted successfully.` };
}

