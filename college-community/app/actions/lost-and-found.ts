"use server";

import { currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { dbConnect } from "@/lib/db/connect";
import { verifyStudentAccess } from "@/lib/student-access";
import Item from "@/models/Item";
import Student from "@/models/Student";
import { CreateItemInput, ItemCategory, ItemData, ItemStatus } from "@/types/item";

// Default SVG placeholder image for items without a photo
const DEFAULT_ITEM_IMAGE =
  "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=800&q=80";

/**
 * Fetch all active ('Lost' or 'Found') items for the student gallery,
 * sorted by newest first. Restricted to verified, non-blocked students.
 */
export async function getActiveItems(params?: {
  status?: "All" | "Lost" | "Found";
  category?: string;
  search?: string;
}): Promise<ItemData[]> {
  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    return [];
  }

  await dbConnect();

  const query: any = {};

  // Status filter: default to both Lost and Found (excluding Resolved)
  if (params?.status && params.status !== "All") {
    query.status = params.status;
  } else {
    query.status = { $in: ["Lost", "Found"] };
  }

  // Category filter
  if (params?.category && params.category !== "All") {
    query.category = params.category;
  }

  // Search filter
  if (params?.search && params.search.trim()) {
    const s = params.search.trim();
    query.$or = [
      { title: { $regex: s, $options: "i" } },
      { description: { $regex: s, $options: "i" } },
      { location: { $regex: s, $options: "i" } },
    ];
  }

  const items = await Item.find(query).sort({ createdAt: -1 }).lean();

  return items.map((doc: any) => ({
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    status: doc.status as ItemStatus,
    category: doc.category as ItemCategory,
    location: doc.location,
    imageUrl: doc.imageUrl || DEFAULT_ITEM_IMAGE,
    reportedBy: doc.reportedBy,
    reportedById: doc.reportedById || undefined,
    contactInfo: doc.contactInfo || undefined,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  }));
}

/**
 * Report a new lost or found item. Restricted to authenticated students.
 */
export async function createLostFoundItem(
  data: CreateItemInput
): Promise<{ success: boolean; message: string; error?: string; item?: ItemData }> {
  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    return { success: false, message: access.error, error: access.error };
  }
  const userId = access.userId;

  await dbConnect();

  if (!data.title?.trim()) {
    return { success: false, message: "Item title is required." };
  }

  if (!data.description?.trim()) {
    return { success: false, message: "Item description is required." };
  }

  if (!data.location?.trim()) {
    return { success: false, message: "Location where the item was lost or found is required." };
  }

  if (!["Lost", "Found"].includes(data.status)) {
    return { success: false, message: "Status must be either 'Lost' or 'Found'." };
  }

  // Resolve student name and details
  let reporterName = "Student";
  let reporterContact = data.contactInfo?.trim() || "";

  try {
    const [user, studentDoc] = await Promise.all([
      currentUser(),
      Student.findOne({ clerkId: userId }).lean(),
    ]);

    if (studentDoc && studentDoc.name) {
      reporterName = studentDoc.name;
      if (!reporterContact && studentDoc.email) {
        reporterContact = studentDoc.email;
      }
    } else if (user) {
      const full = `${user.firstName || ""} ${user.lastName || ""}`.trim();
      if (full) reporterName = full;
      if (!reporterContact && user.primaryEmailAddress?.emailAddress) {
        reporterContact = user.primaryEmailAddress.emailAddress;
      }
    }
  } catch (err) {
    console.warn("Unable to fetch detailed reporter profile, fallback to default:", err);
  }

  const imageUrl = data.imageUrl?.trim() || DEFAULT_ITEM_IMAGE;

  const newItem = await Item.create({
    title: data.title.trim(),
    description: data.description.trim(),
    status: data.status,
    category: data.category || "Other",
    location: data.location.trim(),
    imageUrl,
    reportedBy: reporterName,
    reportedById: userId,
    contactInfo: reporterContact,
  });

  revalidatePath("/dashboard/lost-and-found");
  revalidatePath("/admin/lost-and-found");

  return {
    success: true,
    message: `Your ${data.status.toLowerCase()} item report has been published successfully.`,
    item: {
      id: newItem._id.toString(),
      title: newItem.title,
      description: newItem.description,
      status: newItem.status as ItemStatus,
      category: newItem.category as ItemCategory,
      location: newItem.location,
      imageUrl: newItem.imageUrl,
      reportedBy: newItem.reportedBy,
      reportedById: newItem.reportedById,
      contactInfo: newItem.contactInfo,
      createdAt: newItem.createdAt.toISOString(),
      updatedAt: newItem.updatedAt.toISOString(),
    },
  };
}

/**
 * Mark an item as 'Resolved' by the reporting student.
 */
export async function markItemAsResolvedByStudent(
  id: string
): Promise<{ success: boolean; message: string; error?: string }> {
  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    return { success: false, message: access.error, error: access.error };
  }
  const userId = access.userId;

  await dbConnect();

  const item = await Item.findOne({ _id: id, reportedById: userId });

  if (!item) {
    return {
      success: false,
      message: "Item not found or you are not authorized to update this item.",
    };
  }

  item.status = "Resolved";
  await item.save();

  revalidatePath("/dashboard/lost-and-found");
  revalidatePath("/admin/lost-and-found");

  return { success: true, message: "Item marked as resolved." };
}

