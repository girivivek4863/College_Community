"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyAdminJwt } from "@/lib/auth/jwt";
import { dbConnect } from "@/lib/db/connect";
import Channel from "@/models/Channel";
import Message from "@/models/Message";
import Club from "@/models/Club";
import { ChannelData, ChannelType, CreateChannelInput, MessageData } from "@/types/chat";
import { buildTargetScope } from "@/lib/audience";
import type { TargetScope } from "@/types/audience";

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
 * Fetch all chat channels for admin management.
 */
export async function getAdminAllChannels(): Promise<ChannelData[]> {
  await requireAdmin();
  await dbConnect();

  const channels = await Channel.find().sort({ type: 1, name: 1 }).lean();

  return channels.map((c: any) => ({
    id: c._id.toString(),
    name: c.name,
    type: c.type as ChannelType,
    associatedId: c.associatedId || undefined,
    description: c.description || "",
    targetScope: c.targetScope
      ? {
          type: c.targetScope.type,
          departmentIds: c.targetScope.departmentIds?.map((id: any) => id.toString()) || (c.targetScope.departmentId ? [c.targetScope.departmentId.toString()] : []),
          courseIds: c.targetScope.courseIds?.map((id: any) => id.toString()) || (c.targetScope.courseId ? [c.targetScope.courseId.toString()] : []),
          semesterIds: c.targetScope.semesterIds?.map((id: any) => id.toString()) || [],
          sectionIds: c.targetScope.sectionIds?.map((id: any) => id.toString()) || (c.targetScope.sectionId ? [c.targetScope.sectionId.toString()] : []),
          departmentNames: c.targetScope.departmentNames || (c.targetScope.departmentName ? [c.targetScope.departmentName] : []),
          courseNames: c.targetScope.courseNames || (c.targetScope.courseName ? [c.targetScope.courseName] : []),
          semesterNames: c.targetScope.semesterNames || [],
          sectionNames: c.targetScope.sectionNames || (c.targetScope.sectionName ? [c.targetScope.sectionName] : []),
          label: c.targetScope.label || "All Students",
        }
      : undefined,
    targetScopeLabel: c.targetScope?.label || undefined,
    createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : new Date().toISOString(),
  }));
}

/**
 * Fetch all existing clubs so the admin can select a club when creating a Club channel.
 */
export async function getClubsForChannelAssignment(): Promise<
  { id: string; name: string; category: string }[]
> {
  await requireAdmin();
  await dbConnect();

  const clubs = await Club.find().sort({ name: 1 }).select("_id name category").lean();

  return clubs.map((c: any) => ({
    id: c._id.toString(),
    name: c.name,
    category: c.category,
  }));
}

/**
 * Create a new channel (Global, Club, or Cohort).
 */
export async function createAdminChannel(
  data: CreateChannelInput
): Promise<{ success: boolean; message: string; channel?: ChannelData }> {
  await requireAdmin();
  await dbConnect();

  const cleanName = data.name
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!cleanName) {
    return { success: false, message: "Channel name is required (alphanumeric, hyphens)." };
  }

  const existing = await Channel.findOne({ name: cleanName });
  if (existing) {
    return { success: false, message: `Channel "#${cleanName}" already exists.` };
  }

  let associatedId = data.associatedId?.trim() || "";
  let targetScope: TargetScope | undefined;

  if (data.type === "Club") {
    if (!associatedId) {
      return {
        success: false,
        message: "Please select an existing club for Club-type channels.",
      };
    }

    const clubExists = await Club.findById(associatedId);
    if (!clubExists) {
      return {
        success: false,
        message: "The selected club does not exist.",
      };
    }
  } else if (data.type === "Targeted Academic Group" || data.type === "Cohort") {
    if (data.scope) {
      targetScope = buildTargetScope(data.scope);
    } else if (data.targetScope) {
      targetScope = data.targetScope;
    } else {
      targetScope = {
        type: "COLLEGE_WIDE",
        label: "All Students",
      };
    }
  }

  const createPayload: any = {
    name: cleanName,
    type: data.type || "Global",
    associatedId,
    description: data.description?.trim() || "",
  };

  if ((data.type === "Targeted Academic Group" || data.type === "Cohort") && targetScope) {
    createPayload.targetScope = targetScope;
  }

  const channel: any = await Channel.create(createPayload);

  revalidatePath("/admin/discussions");
  revalidatePath("/dashboard/chat");

  return {
    success: true,
    message: `Channel "#${channel.name}" created successfully.`,
    channel: {
      id: channel._id.toString(),
      name: channel.name,
      type: channel.type as ChannelType,
      associatedId: channel.associatedId,
      description: channel.description,
      targetScope: channel.targetScope
        ? {
            type: channel.targetScope.type,
            departmentIds: channel.targetScope.departmentIds?.map((id: any) => id.toString()) || [],
            courseIds: channel.targetScope.courseIds?.map((id: any) => id.toString()) || [],
            semesterIds: channel.targetScope.semesterIds?.map((id: any) => id.toString()) || [],
            sectionIds: channel.targetScope.sectionIds?.map((id: any) => id.toString()) || [],
            departmentNames: channel.targetScope.departmentNames || [],
            courseNames: channel.targetScope.courseNames || [],
            semesterNames: channel.targetScope.semesterNames || [],
            sectionNames: channel.targetScope.sectionNames || [],
            label: channel.targetScope.label || "All Students",
          }
        : undefined,
      targetScopeLabel: channel.targetScope?.label || undefined,
      createdAt: channel.createdAt.toISOString(),
      updatedAt: channel.updatedAt.toISOString(),
    },
  };
}

/**
 * Delete a channel and remove all its messages.
 */
export async function deleteAdminChannel(
  channelId: string
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const deleted = await Channel.findByIdAndDelete(channelId);
  if (!deleted) {
    return { success: false, message: "Channel not found or already deleted." };
  }

  // Delete all messages belonging to this channel
  await Message.deleteMany({ channelId });

  revalidatePath("/admin/discussions");
  revalidatePath("/dashboard/chat");

  return { success: true, message: `Channel "#${deleted.name}" and all its messages were removed.` };
}

/**
 * Fetch messages in a channel for admin moderation.
 */
export async function getAdminChannelMessages(channelId: string): Promise<MessageData[]> {
  await requireAdmin();
  await dbConnect();

  if (!channelId) return [];

  const messages = await Message.find({ channelId })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return messages.map((m: any) => ({
    id: m._id.toString(),
    channelId: m.channelId.toString(),
    senderId: m.senderId,
    senderName: m.senderName,
    content: m.content,
    createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString(),
  }));
}

/**
 * Delete a message (moderation against spam or harassment).
 */
export async function deleteAdminMessage(
  messageId: string
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  await dbConnect();

  const deleted = await Message.findByIdAndDelete(messageId);
  if (!deleted) {
    return { success: false, message: "Message not found or already deleted." };
  }

  revalidatePath("/admin/discussions");
  revalidatePath("/dashboard/chat");

  return { success: true, message: "Message deleted by moderator." };
}

