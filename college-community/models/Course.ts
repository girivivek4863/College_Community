import mongoose, { Document, Model, Schema, Types } from "mongoose";

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface ICourse extends Document {
  name: string;
  departmentId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const courseSchema = new Schema<ICourse>(
  {
    name: {
      type: String,
      required: [true, "Course name is required"],
      trim: true,
    },
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      required: [true, "Department reference is required"],
      index: true, // optimise queries filtering by department
    },
  },
  {
    timestamps: true,
  }
);

// ─── Model (Next.js hot-reload safe) ─────────────────────────────────────────

const Course: Model<ICourse> =
  mongoose.models.Course ||
  mongoose.model<ICourse>("Course", courseSchema);

export default Course;

