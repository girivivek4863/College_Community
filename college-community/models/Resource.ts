import mongoose, { Document, Model, Schema } from "mongoose";

export type ResourceType = "Syllabus" | "Academic Calendar" | "Notes" | "PYQ";

export interface IResource extends Document {
  title: string;
  resourceType: ResourceType;
  fileUrl: string;
  targetCohort: string; // e.g. "all", branch name, or "Computer Science & Engineering - Semester 3"
  createdAt: Date;
  updatedAt: Date;
}

const resourceSchema = new Schema<IResource>(
  {
    title: {
      type: String,
      required: [true, "Resource title is required"],
      trim: true,
    },
    resourceType: {
      type: String,
      enum: ["Syllabus", "Academic Calendar", "Notes", "PYQ"],
      required: [true, "Resource type is required"],
      index: true,
    },
    fileUrl: {
      type: String,
      required: [true, "File URL or document link is required"],
      trim: true,
    },
    targetCohort: {
      type: String,
      default: "all",
      trim: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Resource: Model<IResource> =
  mongoose.models.Resource ||
  mongoose.model<IResource>("Resource", resourceSchema);

export default Resource;

