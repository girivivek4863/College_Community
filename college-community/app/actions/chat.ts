"use server";

import { currentUser } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/db/connect";
import { verifyStudentAccess } from "@/lib/student-access";
import Channel from "@/models/Channel";
import Message from "@/models/Message";
import Club from "@/models/Club";
import { ChannelData, ChannelType, MessageData } from "@/types/chat";
import { buildStudentScopeFilter } from "@/lib/audience";

/**
 * Fetch all channels accessible to the currently authenticated & verified student.
 */
export async function getAccessibleChannels(): Promise<ChannelData[]> {
  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    return [];
  }

  await dbConnect();
  const userId = access.userId;

  // Base accessible condition: All Global channels
  const accessibleQuery: any[] = [{ type: "Global" }];

  // 1. Resolve clubs the student has joined
  const joinedClubs = await Club.find({ members: userId }).select("_id").lean();
  const joinedClubIds = joinedClubs.map((c: any) => c._id.toString());

  if (joinedClubIds.length > 0) {
    accessibleQuery.push({
      type: "Club",
      associatedId: { $in: joinedClubIds },
    });
  }

  // 2. Resolve student's academic mapping & cohort
  const student = access.student as {
    departmentId?: { toString(): string };
    courseId?: { toString(): string };
    semesterId?: { toString(): string };
    sectionId?: { toString(): string };
    branch?: string;
    yearOrSemester?: string;
  };

  // 2a. Granular Target Audience Scope matching for "Targeted Academic Group" channels
  const scopeConditions = buildStudentScopeFilter({
    departmentId: student.departmentId?.toString(),
    courseId: student.courseId?.toString(),
    semesterId: student.semesterId?.toString(),
    sectionId: student.sectionId?.toString(),
  });

  if (scopeConditions.length > 0) {
    accessibleQuery.push({
      type: { $in: ["Targeted Academic Group", "Cohort"] },
      $or: scopeConditions,
    });
  }

  // 2b. Legacy fallback for old Cohort channels using associatedId
  const cohortFilters: string[] = [];
  if (student.branch) cohortFilters.push(student.branch.trim());
  if (student.yearOrSemester) cohortFilters.push(student.yearOrSemester.trim());
  if (student.departmentId) cohortFilters.push(student.departmentId.toString());

  if (cohortFilters.length > 0) {
    accessibleQuery.push({
      type: "Cohort",
      associatedId: { $in: cohortFilters },
    });
  }

  const channels = await Channel.find({ $or: accessibleQuery })
    .sort({ type: 1, name: 1 })
    .lean();

  return channels.map((c: any) => ({
    id: c._id.toString(),
    name: c.name,
    type: c.type as ChannelType,
    associatedId: c.associatedId || undefined,
    description: c.description || "",
    targetScope: c.targetScope
      ? {
          type: c.targetScope.type,
          departmentIds: c.targetScope.departmentIds?.map((id: any) => id.toString()) || [],
          courseIds: c.targetScope.courseIds?.map((id: any) => id.toString()) || [],
          semesterIds: c.targetScope.semesterIds?.map((id: any) => id.toString()) || [],
          sectionIds: c.targetScope.sectionIds?.map((id: any) => id.toString()) || [],
          departmentNames: c.targetScope.departmentNames || [],
          courseNames: c.targetScope.courseNames || [],
          semesterNames: c.targetScope.semesterNames || [],
          sectionNames: c.targetScope.sectionNames || [],
          label: c.targetScope.label || "All Students",
        }
      : undefined,
    targetScopeLabel: c.targetScope?.label || undefined,
    createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : new Date().toISOString(),
  }));
}

/**
 * Fetch messages for a specific channel, sorted oldest to newest.
 */
export async function getMessages(channelId: string): Promise<MessageData[]> {
  if (!channelId) return [];

  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    return [];
  }

  await dbConnect();

  const messages = await Message.find({ channelId })
    .sort({ createdAt: 1 })
    .limit(150)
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
 * Send a message to a specific channel. Restricted to authenticated, verified students.
 */
export async function sendMessage(
  channelId: string,
  content: string
): Promise<{ success: boolean; message?: MessageData; error?: string }> {
  const access = await verifyStudentAccess({ requireVerified: true });
  if (!access.ok) {
    return { success: false, error: access.error };
  }
  const userId = access.userId;

  const cleanContent = content?.trim();
  if (!cleanContent) {
    return { success: false, error: "Message content cannot be empty." };
  }

  await dbConnect();

  // Resolve sender name
  let senderName = (access.student.name as string) || "Student";
  try {
    if (!access.student.name) {
      const user = await currentUser();
      if (user) {
        const full = `${user.firstName || ""} ${user.lastName || ""}`.trim();
        if (full) senderName = full;
      }
    }
  } catch (err) {
    console.warn("Could not fetch user name for message, using fallback:", err);
  }

  const newMsg = await Message.create({
    channelId,
    senderId: userId,
    senderName,
    content: cleanContent,
  });

  return {
    success: true,
    message: {
      id: newMsg._id.toString(),
      channelId: newMsg.channelId.toString(),
      senderId: newMsg.senderId,
      senderName: newMsg.senderName,
      content: newMsg.content,
      createdAt: newMsg.createdAt.toISOString(),
    },
  };
}

