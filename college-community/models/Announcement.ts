import mongoose, { Document, Model, Schema } from "mongoose";

export type AnnouncementType = "Urgent" | "Exam" | "Event" | "General";

export interface IAnnouncement extends Document {
  title: string;
  description: string;
  type: AnnouncementType;
  targetCohort?: string; // Optional: branch name, semester, or "all"
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<IAnnouncement>(
  {
    title: {
      type: String,
      required: [true, "Announcement title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Announcement description is required"],
      trim: true,
    },
    type: {
      type: String,
      enum: ["Urgent", "Exam", "Event", "General"],
      default: "General",
      required: true,
      index: true,
    },
    targetCohort: {
      type: String,
      trim: true,
      default: "all",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Announcement: Model<IAnnouncement> =
  mongoose.models.Announcement ||
  mongoose.model<IAnnouncement>("Announcement", announcementSchema);

export default Announcement;

