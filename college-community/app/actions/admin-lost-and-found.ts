"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Item from "@/models/Item";
import { ItemCategory, ItemData, ItemStatus } from "@/types/item";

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

// ─── Admin Moderation Actions ─────────────────────────────────────────────────

/**
 * Fetch all items (Lost, Found, Resolved) for admin moderation.
 */
export async function getAdminLostFoundItems(): Promise<ItemData[]> {
  await requireAdmin();
  await dbConnect();

  const items = await Item.find().sort({ createdAt: -1 }).lean();

  return items.map((doc: any) => ({
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    status: doc.status as ItemStatus,
    category: doc.category as ItemCategory,
    location: doc.location,
    imageUrl: doc.imageUrl || "",
    reportedBy: doc.reportedBy,
    reportedById: doc.reportedById || undefined,
    contactInfo: doc.contactInfo || undefined,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  }));
}

/**
 * Mark an item as 'Resolved' or change its status (for admin moderation).
 */
export async function updateItemStatusByAdmin(
  id: string,
  status: ItemStatus
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const updated = await Item.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  );

  if (!updated) {
    return { success: false, message: "Item not found." };
  }

  revalidatePath("/admin/lost-and-found");
  revalidatePath("/dashboard/lost-and-found");

  return { success: true, message: `Item marked as ${status}.` };
}

/**
 * Delete a reported item to prevent spam or inappropriate content.
 */
export async function deleteItemByAdmin(
  id: string
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const deleted = await Item.findByIdAndDelete(id);

  if (!deleted) {
    return { success: false, message: "Item not found or already deleted." };
  }

  revalidatePath("/admin/lost-and-found");
  revalidatePath("/dashboard/lost-and-found");

  return { success: true, message: "Reported item deleted successfully." };
}

