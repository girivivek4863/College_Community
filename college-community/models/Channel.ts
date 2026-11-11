import mongoose, { Document, Model, Schema } from "mongoose";
import { CHANNEL_TYPES, ChannelType } from "@/types/chat";

export { CHANNEL_TYPES, type ChannelType };

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface IChannel extends Document {
  name: string;
  type: ChannelType;
  associatedId?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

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
      required: [true, "Channel type is required ('Global', 'Club', 'Cohort')"],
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
  },
  {
    timestamps: true,
  }
);

// ─── Model Export (Next.js hot-reload safe) ───────────────────────────────────

const Channel: Model<IChannel> =
  mongoose.models.Channel || mongoose.model<IChannel>("Channel", channelSchema);

export default Channel;

