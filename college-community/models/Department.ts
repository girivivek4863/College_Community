import mongoose, { Document, Model, Schema } from "mongoose";

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface IDepartment extends Document {
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const departmentSchema = new Schema<IDepartment>(
  {
    name: {
      type: String,
      required: [true, "Department name is required"],
      unique: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Model (Next.js hot-reload safe) ─────────────────────────────────────────

const Department: Model<IDepartment> =
  mongoose.models.Department ||
  mongoose.model<IDepartment>("Department", departmentSchema);

export default Department;

