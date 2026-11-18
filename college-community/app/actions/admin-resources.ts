"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Resource, { ResourceType } from "@/models/Resource";
import mongoose from "mongoose";
import type { TargetScope } from "@/types/audience";
import { buildTargetScope, type ScopeFormValues } from "@/lib/audience";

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
  scope?: ScopeFormValues;
  targetCohort?: string;
}

export interface AdminResourceItem {
  id: string;
  title: string;
  resourceType: ResourceType;
  fileUrl: string;
  targetScope?: TargetScope;
  targetScopeLabel: string;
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
    targetScope: doc.targetScope
      ? {
          type: doc.targetScope.type,
          departmentIds: doc.targetScope.departmentIds?.map((id: any) => id.toString()) || (doc.targetScope.departmentId ? [doc.targetScope.departmentId.toString()] : []),
          courseIds: doc.targetScope.courseIds?.map((id: any) => id.toString()) || (doc.targetScope.courseId ? [doc.targetScope.courseId.toString()] : []),
          semesterIds: doc.targetScope.semesterIds?.map((id: any) => id.toString()) || [],
          sectionIds: doc.targetScope.sectionIds?.map((id: any) => id.toString()) || (doc.targetScope.sectionId ? [doc.targetScope.sectionId.toString()] : []),
          departmentNames: doc.targetScope.departmentNames || (doc.targetScope.departmentName ? [doc.targetScope.departmentName] : []),
          courseNames: doc.targetScope.courseNames || (doc.targetScope.courseName ? [doc.targetScope.courseName] : []),
          semesterNames: doc.targetScope.semesterNames || [],
          sectionNames: doc.targetScope.sectionNames || (doc.targetScope.sectionName ? [doc.targetScope.sectionName] : []),
          departmentId: doc.targetScope.departmentId?.toString(),
          courseId: doc.targetScope.courseId?.toString(),
          sectionId: doc.targetScope.sectionId?.toString(),
          departmentName: doc.targetScope.departmentName || "",
          courseName: doc.targetScope.courseName || "",
          sectionName: doc.targetScope.sectionName || "",
          label: doc.targetScope.label || "All Students",
        }
      : undefined,
    targetScopeLabel: doc.targetScope?.label || doc.targetCohort || "All Students",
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

    // Determine targetScope & legacy targetCohort
    let targetScope: TargetScope;
    let targetCohort = "all";

    if (data.scope) {
      targetScope = buildTargetScope(data.scope);
      targetCohort = targetScope.type === "COLLEGE_WIDE" ? "all" : (targetScope.label || "all");
    } else {
      const cohort = data.targetCohort?.trim() || "all";
      targetCohort = cohort;
      targetScope = {
        type: cohort === "all" ? "COLLEGE_WIDE" : "DEPARTMENT_WIDE",
        label: cohort === "all" ? "All Students" : cohort,
      };
    }

    const created = await Resource.create({
      title: data.title.trim(),
      resourceType: data.resourceType,
      fileUrl: data.fileUrl.trim(),
      targetScope,
      targetCohort,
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

    let updateFields: any = {
      title: data.title.trim(),
      resourceType: data.resourceType,
      fileUrl: data.fileUrl.trim(),
    };

    if (data.scope) {
      const targetScope = buildTargetScope(data.scope);
      const targetCohort = targetScope.type === "COLLEGE_WIDE" ? "all" : (targetScope.label || "all");
      updateFields.targetScope = targetScope;
      updateFields.targetCohort = targetCohort;
    } else if (data.targetCohort !== undefined) {
      updateFields.targetCohort = data.targetCohort.trim() || "all";
    }

    const updated = await Resource.findByIdAndUpdate(
      id,
      updateFields,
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

