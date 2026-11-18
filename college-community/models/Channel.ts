import mongoose, { Document, Model, Schema } from "mongoose";
import { CHANNEL_TYPES, ChannelType } from "@/types/chat";
import type { TargetScope } from "@/types/audience";

export { CHANNEL_TYPES, type ChannelType };

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface IChannel extends Document {
  name: string;
  type: ChannelType;
  associatedId?: string;
  description?: string;
  targetScope?: TargetScope;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Target Scope Sub-Schema ─────────────────────────────────────────────────

const targetScopeSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["COLLEGE_WIDE", "DEPARTMENT_WIDE", "COURSE_WIDE", "MULTI_SEMESTER", "SEMESTER_WIDE", "SPECIFIC_SECTION"],
      required: true,
    },
    departmentIds: [{ type: Schema.Types.ObjectId, ref: "Department" }],
    courseIds: [{ type: Schema.Types.ObjectId, ref: "Course" }],
    semesterIds: [{ type: Schema.Types.ObjectId, ref: "Semester" }],
    sectionIds: [{ type: Schema.Types.ObjectId, ref: "Section" }],
    departmentNames: [{ type: String }],
    courseNames: [{ type: String }],
    semesterNames: [{ type: String }],
    sectionNames: [{ type: String }],
    // Backward-compat single fields
    departmentId: { type: Schema.Types.ObjectId, ref: "Department", default: null },
    courseId: { type: Schema.Types.ObjectId, ref: "Course", default: null },
    sectionId: { type: Schema.Types.ObjectId, ref: "Section", default: null },
    departmentName: { type: String, default: "" },
    courseName: { type: String, default: "" },
    sectionName: { type: String, default: "" },
    label: { type: String, required: true },
  },
  { _id: false }
);

// ─── Mongoose Schema ──────────────────────────────────────────────────────────

const channelSchema = new Schema<IChannel>(
  {
    name: {
      type: String,
      required: [true, "Channel name is required"],
      trim: true,
      maxlength: [80, "Channel name cannot exceed 80 characters"],
      index: true,
    },
    type: {
      type: String,
      required: [true, "Channel type is required ('Global', 'Club', 'Targeted Academic Group', 'Cohort')"],
      enum: {
        values: CHANNEL_TYPES,
        message: "{VALUE} is not a valid channel type",
      },
      default: "Global",
      index: true,
    },
    associatedId: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    targetScope: {
      type: targetScopeSchema,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Model Export (Next.js hot-reload safe) ───────────────────────────────────

if (mongoose.models.Channel) {
  const existingPaths = (mongoose.models.Channel as any).schema?.paths;
  if (!existingPaths?.targetScope) {
    delete (mongoose.models as any).Channel;
  }
}

const Channel: Model<IChannel> =
  mongoose.models.Channel || mongoose.model<IChannel>("Channel", channelSchema);

export const ChatChannel = Channel;
export default Channel;

