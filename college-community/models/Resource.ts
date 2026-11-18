import mongoose, { Document, Model, Schema, Types } from "mongoose";
import type { TargetScope, TargetScopeType } from "@/types/audience";

export type ResourceType = "Syllabus" | "Academic Calendar" | "Notes" | "PYQ";
export type ExamTerm = "Mid" | "End";

export interface IResource extends Document {
  title: string;
  resourceType: ResourceType;
  fileUrl: string;

  // ── Hierarchical Subject & Term Fields ──
  subjectName?: string;
  examTerm?: ExamTerm | null;

  // ── New rich scope ──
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
    // Hierarchical categorization fields
    subjectName: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    examTerm: {
      type: String,
      enum: {
        values: ["Mid", "End", null],
        message: "{VALUE} is not a valid exam term. Must be 'Mid' or 'End'.",
      },
      default: null,
      required: false,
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
      default: "all",
      trim: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure hot-reloading does not use an outdated cached model without subjectName or examTerm
if (mongoose.models.Resource) {
  const existingPaths = (mongoose.models.Resource as any).schema?.paths;
  if (!existingPaths?.subjectName || !existingPaths?.examTerm) {
    delete (mongoose.models as any).Resource;
  }
}

const Resource: Model<IResource> =
  mongoose.models.Resource ||
  mongoose.model<IResource>("Resource", resourceSchema);

export const AcademicResource = Resource;
export default Resource;
