"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Resource, { ResourceType, ExamTerm } from "@/models/Resource";
import mongoose from "mongoose";
import type { TargetScope } from "@/types/audience";
import { buildTargetScope, type ScopeFormValues } from "@/lib/audience";
import { uploadToCloudinary } from "@/lib/cloudinary";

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
  subjectName?: string;
  examTerm?: ExamTerm | null;
  scope?: ScopeFormValues;
  targetCohort?: string;
}

export interface AdminResourceItem {
  id: string;
  title: string;
  resourceType: ResourceType;
  fileUrl: string;
  subjectName?: string;
  examTerm?: ExamTerm | null;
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
    subjectName: doc.subjectName || "",
    examTerm: (doc.examTerm as ExamTerm) || null,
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

export async function getAdminResourceSubjects(): Promise<string[]> {
  await requireAdmin();
  await dbConnect();
  const subjects = await Resource.distinct("subjectName", {
    subjectName: { $exists: true, $ne: "" },
  });
  return subjects.filter(Boolean).sort((a: string, b: string) => a.localeCompare(b));
}

export async function createResource(input: FormData | ResourceFormData) {
  await requireAdmin();

  let title = "";
  let resourceType: ResourceType = "Syllabus";
  let fileUrl = "";
  let subjectName = "";
  let examTerm: ExamTerm | null = null;
  let scope: ScopeFormValues | undefined;
  let targetCohort: string | undefined;

  try {
    if (input instanceof FormData) {
      title = (input.get("title") as string) || "";
      resourceType = (input.get("resourceType") as ResourceType) || "Syllabus";
      fileUrl = (input.get("fileUrl") as string) || "";
      subjectName = ((input.get("subjectName") as string) || "").trim();
      const rawExamTerm = (input.get("examTerm") as string) || "";
      if (rawExamTerm === "Mid" || rawExamTerm === "End") {
        examTerm = rawExamTerm;
      }
      targetCohort = (input.get("targetCohort") as string) || undefined;

      const scopeRaw = input.get("scope");
      if (typeof scopeRaw === "string" && scopeRaw.trim()) {
        try {
          scope = JSON.parse(scopeRaw);
        } catch {
          scope = undefined;
        }
      }

      const fileEntry = input.get("file");
      if (
        fileEntry &&
        typeof fileEntry === "object" &&
        "arrayBuffer" in fileEntry &&
        (fileEntry as File).size > 0
      ) {
        const file = fileEntry as File;
        console.log(`[Admin Resource] Received binary file for creation: ${file.name} (${file.size} bytes, type: ${file.type})`);
        const arrayBuffer = await file.arrayBuffer();
        const fileBuffer = Buffer.from(arrayBuffer);
        const uploadResult = await uploadToCloudinary(fileBuffer, {
          folder: "college-community/academic-resources",
          filename: file.name,
          mimeType: file.type || "application/pdf",
        });
        fileUrl = uploadResult.secure_url;
        console.log(`[Admin Resource] Resource file saved to Cloudinary: ${fileUrl}`);
      }
    } else {
      title = input.title;
      resourceType = input.resourceType;
      fileUrl = input.fileUrl;
      subjectName = (input.subjectName || "").trim();
      examTerm = input.examTerm || null;
      scope = input.scope;
      targetCohort = input.targetCohort;
    }

    if (!title.trim()) {
      return { success: false, message: "Resource title is required." };
    }
    if (!fileUrl.trim()) {
      return { success: false, message: "File attachment or document link is required." };
    }

    const validTypes: ResourceType[] = ["Syllabus", "Academic Calendar", "Notes", "PYQ"];
    if (!validTypes.includes(resourceType)) {
      return { success: false, message: "Invalid resource type selected." };
    }

    // Validation for hierarchical categorization
    if (resourceType === "Notes" || resourceType === "PYQ") {
      if (!subjectName) {
        return { success: false, message: `Subject name is required for ${resourceType}.` };
      }
    } else {
      subjectName = "";
      examTerm = null;
    }

    if (resourceType === "PYQ") {
      if (!examTerm || (examTerm !== "Mid" && examTerm !== "End")) {
        return { success: false, message: "Exam term ('Mid' or 'End') is required for PYQ papers." };
      }
    } else {
      examTerm = null;
    }

    await dbConnect();

    // Determine targetScope & legacy targetCohort
    let targetScope: TargetScope;
    let finalTargetCohort = "all";

    if (scope) {
      targetScope = buildTargetScope(scope);
      finalTargetCohort = targetScope.type === "COLLEGE_WIDE" ? "all" : (targetScope.label || "all");
    } else {
      const cohort = targetCohort?.trim() || "all";
      finalTargetCohort = cohort;
      targetScope = {
        type: cohort === "all" ? "COLLEGE_WIDE" : "DEPARTMENT_WIDE",
        label: cohort === "all" ? "All Students" : cohort,
      };
    }

    const payload: any = {
      title: title.trim(),
      resourceType,
      fileUrl: fileUrl.trim(),
      targetScope,
      targetCohort: finalTargetCohort,
    };

    if (resourceType === "Notes" || resourceType === "PYQ") {
      payload.subjectName = subjectName.trim();
    } else {
      payload.subjectName = "";
    }

    if (resourceType === "PYQ") {
      payload.examTerm = examTerm;
    } else {
      payload.examTerm = null;
    }

    const created = await Resource.create(payload);

    revalidatePath("/admin/resources");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/resources");

    return {
      success: true,
      message: `${resourceType} uploaded successfully to Cloudinary.`,
      id: created._id.toString(),
      fileUrl: created.fileUrl,
      subjectName: created.subjectName,
      examTerm: created.examTerm,
    };
  } catch (error: any) {
    console.error("[Admin Resource] Create error:", error);
    return { success: false, message: error?.message || "Failed to create resource." };
  }
}

export async function updateResource(id: string, input: FormData | ResourceFormData) {
  await requireAdmin();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { success: false, message: "Invalid resource ID." };
  }

  let title = "";
  let resourceType: ResourceType = "Syllabus";
  let fileUrl = "";
  let subjectName = "";
  let examTerm: ExamTerm | null = null;
  let scope: ScopeFormValues | undefined;
  let targetCohort: string | undefined;

  try {
    if (input instanceof FormData) {
      title = (input.get("title") as string) || "";
      resourceType = (input.get("resourceType") as ResourceType) || "Syllabus";
      fileUrl = (input.get("fileUrl") as string) || "";
      subjectName = ((input.get("subjectName") as string) || "").trim();
      const rawExamTerm = (input.get("examTerm") as string) || "";
      if (rawExamTerm === "Mid" || rawExamTerm === "End") {
        examTerm = rawExamTerm;
      }
      targetCohort = (input.get("targetCohort") as string) || undefined;

      const scopeRaw = input.get("scope");
      if (typeof scopeRaw === "string" && scopeRaw.trim()) {
        try {
          scope = JSON.parse(scopeRaw);
        } catch {
          scope = undefined;
        }
      }

      const fileEntry = input.get("file");
      if (
        fileEntry &&
        typeof fileEntry === "object" &&
        "arrayBuffer" in fileEntry &&
        (fileEntry as File).size > 0
      ) {
        const file = fileEntry as File;
        console.log(`[Admin Resource] Received binary file for creation: ${file.name} (${file.size} bytes, type: ${file.type})`);
        const arrayBuffer = await file.arrayBuffer();
        const fileBuffer = Buffer.from(arrayBuffer);
        const uploadResult = await uploadToCloudinary(fileBuffer, {
          folder: "college-community/academic-resources",
          filename: file.name,
          mimeType: file.type || "application/pdf",
        });
        fileUrl = uploadResult.secure_url;
        console.log(`[Admin Resource] Resource file saved to Cloudinary: ${fileUrl}`);
      }
    } else {
      title = input.title;
      resourceType = input.resourceType;
      fileUrl = input.fileUrl;
      subjectName = (input.subjectName || "").trim();
      examTerm = input.examTerm || null;
      scope = input.scope;
      targetCohort = input.targetCohort;
    }

    if (!title.trim()) {
      return { success: false, message: "Title is required." };
    }

    // Validation for hierarchical categorization
    if (resourceType === "Notes" || resourceType === "PYQ") {
      if (!subjectName) {
        return { success: false, message: `Subject name is required for ${resourceType}.` };
      }
    } else {
      subjectName = "";
      examTerm = null;
    }

    if (resourceType === "PYQ") {
      if (!examTerm || (examTerm !== "Mid" && examTerm !== "End")) {
        return { success: false, message: "Exam term ('Mid' or 'End') is required for PYQ papers." };
      }
    } else {
      examTerm = null;
    }

    await dbConnect();

    let updateFields: any = {
      title: title.trim(),
      resourceType,
    };

    if (resourceType === "Notes" || resourceType === "PYQ") {
      updateFields.subjectName = subjectName.trim();
    } else {
      updateFields.subjectName = "";
    }

    if (resourceType === "PYQ") {
      updateFields.examTerm = examTerm;
    } else {
      updateFields.examTerm = null;
    }

    if (fileUrl.trim()) {
      updateFields.fileUrl = fileUrl.trim();
    }

    if (scope) {
      const targetScope = buildTargetScope(scope);
      const computedCohort = targetScope.type === "COLLEGE_WIDE" ? "all" : (targetScope.label || "all");
      updateFields.targetScope = targetScope;
      updateFields.targetCohort = computedCohort;
    } else if (targetCohort !== undefined) {
      updateFields.targetCohort = targetCohort.trim() || "all";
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

    return {
      success: true,
      message: "Resource updated successfully.",
      fileUrl: updated.fileUrl,
      subjectName: updated.subjectName,
      examTerm: updated.examTerm,
    };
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

