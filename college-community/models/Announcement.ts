import mongoose, { Document, Model, Schema, Types } from "mongoose";
import type { TargetScope, TargetScopeType } from "@/types/audience";

export type AnnouncementType = "Urgent" | "Exam" | "Event" | "General";

export interface IAnnouncement extends Document {
  title: string;
  description: string;
  type: AnnouncementType;

  // ── New rich scope (replaces the flat targetCohort string) ──
  targetScope: TargetScope;

  // ── Legacy field kept for backward-compat read; derived at save ──
  targetCohort?: string;

  createdAt: Date;
  updatedAt: Date;
}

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
    targetScope: {
      type: targetScopeSchema,
      required: true,
      default: () => ({
        type: "COLLEGE_WIDE",
        semesterIds: [],
        semesterNames: [],
        label: "All Students",
      }),
    },
    // Legacy string kept for the student-side regex query fallback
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
