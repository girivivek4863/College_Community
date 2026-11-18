import type { TargetScope } from "@/types/audience";
import type { ScopeFormValues } from "@/lib/audience";

export const CHANNEL_TYPES = [
  "Global",
  "Club",
  "Targeted Academic Group",
  "Cohort",
] as const;
export type ChannelType = (typeof CHANNEL_TYPES)[number];

export interface ChannelData {
  id: string;
  name: string;
  type: ChannelType;
  associatedId?: string;
  description?: string;
  targetScope?: TargetScope;
  targetScopeLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageData {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface CreateChannelInput {
  name: string;
  type: ChannelType;
  associatedId?: string;
  description?: string;
  scope?: ScopeFormValues;
  targetScope?: TargetScope;
}

