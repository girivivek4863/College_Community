"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Resource, { ResourceType } from "@/models/Resource";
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

// ─── CRUD SERVER ACTIONS ──────────────────────────────────────────────────────

export interface ResourceFormData {
  title: string;
  resourceType: ResourceType;
  fileUrl: string;
  targetCohort?: string;
}

export interface AdminResourceItem {
  id: string;
  title: string;
  resourceType: ResourceType;
  fileUrl: string;
  targetCohort: string;
  createdAt: string;
  updatedAt: string;
}

export async function getAdminResources(): Promise<AdminResourceItem[]> {
  await requireAdmin();
  await dbConnect();

  const items = await Resource.find().sort({ createdAt: -1 }).lean();

  return items.map((doc: any) => ({
    id: doc._id.toString(),
    title: doc.title,
    resourceType: doc.resourceType as ResourceType,
    fileUrl: doc.fileUrl,
    targetCohort: doc.targetCohort || "all",
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }));
}

export async function createResource(data: ResourceFormData) {
  await requireAdmin();

  if (!data.title?.trim()) {
    return { success: false, message: "Resource title is required." };
  }
  if (!data.fileUrl?.trim()) {
    return { success: false, message: "File URL or document link is required." };
  }

  const validTypes: ResourceType[] = ["Syllabus", "Academic Calendar", "Notes", "PYQ"];
  if (!validTypes.includes(data.resourceType)) {
    return { success: false, message: "Invalid resource type selected." };
  }

  try {
    await dbConnect();
    const created = await Resource.create({
      title: data.title.trim(),
      resourceType: data.resourceType,
      fileUrl: data.fileUrl.trim(),
      targetCohort: data.targetCohort?.trim() || "all",
    });

    revalidatePath("/admin/resources");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/resources");

    return {
      success: true,
      message: `${data.resourceType} uploaded successfully.`,
      id: created._id.toString(),
    };
  } catch (error: any) {
    console.error("[Admin Resource] Create error:", error);
    return { success: false, message: error?.message || "Failed to create resource." };
  }
}

export async function updateResource(id: string, data: ResourceFormData) {
  await requireAdmin();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid resource ID." };
  }
  if (!data.title?.trim() || !data.fileUrl?.trim()) {
    return { success: false, message: "Title and File URL are required." };
  }

  try {
    await dbConnect();
    const updated = await Resource.findByIdAndUpdate(
      id,
      {
        title: data.title.trim(),
        resourceType: data.resourceType,
        fileUrl: data.fileUrl.trim(),
        targetCohort: data.targetCohort?.trim() || "all",
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return { success: false, message: "Resource not found." };
    }

    revalidatePath("/admin/resources");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/resources");

    return { success: true, message: "Resource updated successfully." };
  } catch (error: any) {
    console.error("[Admin Resource] Update error:", error);
    return { success: false, message: error?.message || "Failed to update resource." };
  }
}

export async function deleteResource(id: string) {
  await requireAdmin();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid resource ID." };
  }

  try {
    await dbConnect();
    const deleted = await Resource.findByIdAndDelete(id);

    if (!deleted) {
      return { success: false, message: "Resource not found." };
    }

    revalidatePath("/admin/resources");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/resources");

    return { success: true, message: "Resource deleted successfully." };
  } catch (error: any) {
    console.error("[Admin Resource] Delete error:", error);
    return { success: false, message: error?.message || "Failed to delete resource." };
  }
}

