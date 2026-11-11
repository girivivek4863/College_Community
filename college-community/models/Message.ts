import mongoose, { Document, Model, Schema, Types } from "mongoose";

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface IMessage extends Document {
  channelId: Types.ObjectId;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Mongoose Schema ──────────────────────────────────────────────────────────

const messageSchema = new Schema<IMessage>(
  {
    channelId: {
      type: Schema.Types.ObjectId,
      ref: "Channel",
      required: [true, "Channel reference is required"],
      index: true,
    },
    senderId: {
      type: String,
      required: [true, "Sender ID is required"],
      index: true,
    },
    senderName: {
      type: String,
      required: [true, "Sender name is required"],
      trim: true,
    },
    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
      maxlength: [4000, "Message cannot exceed 4000 characters"],
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for instant chronological message retrieval within a channel
messageSchema.index({ channelId: 1, createdAt: 1 });

// ─── Model Export (Next.js hot-reload safe) ───────────────────────────────────

const Message: Model<IMessage> =
  mongoose.models.Message || mongoose.model<IMessage>("Message", messageSchema);

export default Message;

