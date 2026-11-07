import mongoose, { Document, Model, Schema, Types } from "mongoose";

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface ISection extends Document {
  name: string;
  semesterId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const sectionSchema = new Schema<ISection>(
  {
    name: {
      type: String,
      required: [true, "Section name is required"],
      trim: true,
    },
    semesterId: {
      type: Schema.Types.ObjectId,
      ref: "Semester",
      required: [true, "Semester reference is required"],
      index: true, // optimise queries filtering by semester
    },
  },
  {
    timestamps: true,
  }
);

// ─── Model (Next.js hot-reload safe) ─────────────────────────────────────────

const Section: Model<ISection> =
  mongoose.models.Section ||
  mongoose.model<ISection>("Section", sectionSchema);

export default Section;

