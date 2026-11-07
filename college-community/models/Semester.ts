import mongoose, { Document, Model, Schema, Types } from "mongoose";

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface ISemester extends Document {
  number: number;
  courseId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const semesterSchema = new Schema<ISemester>(
  {
    number: {
      type: Number,
      required: [true, "Semester number is required"],
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true, // optimise queries filtering by course
    },
  },
  {
    timestamps: true,
  }
);

// ─── Model (Next.js hot-reload safe) ─────────────────────────────────────────

const Semester: Model<ISemester> =
  mongoose.models.Semester ||
  mongoose.model<ISemester>("Semester", semesterSchema);

export default Semester;

