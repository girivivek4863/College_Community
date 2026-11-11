"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/db/connect";
import Club from "@/models/Club";
import { ClubCategory, ClubData } from "@/types/club";

/**
 * Fetch all clubs for the student discovery page with membership state.
 */
export async function getAllClubs(category?: string): Promise<ClubData[]> {
  await dbConnect();
  const { userId } = await auth();

  const query: any = {};
  if (category && category !== "All") {
    query.category = category;
  }

  const clubs = await Club.find(query).sort({ name: 1 }).lean();

  return clubs.map((c: any) => {
    const membersList: string[] = Array.isArray(c.members) ? c.members : [];
    return {
      id: c._id.toString(),
      name: c.name,
      description: c.description,
      category: c.category as ClubCategory,
      bannerImageUrl: c.bannerImageUrl,
      membershipCriteria: c.membershipCriteria || "",
      memberCount: membersList.length,
      isMember: userId ? membersList.includes(userId) : false,
      createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : new Date().toISOString(),
    };
  });
}

/**
 * Join a club or society (adds student's Clerk ID to club's members array).
 */
export async function joinClub(
  clubId: string
): Promise<{ success: boolean; message: string; memberCount?: number }> {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, message: "Unauthorized: Please sign in to join clubs." };
  }

  await dbConnect();

  const updatedClub = await Club.findByIdAndUpdate(
    clubId,
    { $addToSet: { members: userId } },
    { new: true }
  ).lean();

  if (!updatedClub) {
    return { success: false, message: "Club not found." };
  }

  revalidatePath("/dashboard/clubs");
  revalidatePath("/admin/clubs");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `You have successfully joined ${(updatedClub as any).name}!`,
    memberCount: (updatedClub as any).members?.length || 0,
  };
}

/**
 * Leave a club or society (removes student's Clerk ID from club's members array).
 */
export async function leaveClub(
  clubId: string
): Promise<{ success: boolean; message: string; memberCount?: number }> {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, message: "Unauthorized: Please sign in." };
  }

  await dbConnect();

  const updatedClub = await Club.findByIdAndUpdate(
    clubId,
    { $pull: { members: userId } },
    { new: true }
  ).lean();

  if (!updatedClub) {
    return { success: false, message: "Club not found." };
  }

  revalidatePath("/dashboard/clubs");
  revalidatePath("/admin/clubs");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `You have left ${(updatedClub as any).name}.`,
    memberCount: (updatedClub as any).members?.length || 0,
  };
}

