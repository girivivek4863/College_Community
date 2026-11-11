import mongoose, { Document, Model, Schema, Types } from "mongoose";

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface ISemester extends Document {
  name: string;
  number?: number;
  courseId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const semesterSchema = new Schema<ISemester>(
  {
    name: {
      type: String,
      required: [true, "Semester name is required"],
      trim: true,
    },
    number: {
      type: Number,
      required: false,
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

// Auto-derive number from name (e.g. "Semester 5" -> 5) and name from number (5 -> "Semester 5")
semesterSchema.pre("validate", function () {
  if (!this.name && this.number != null) {
    this.name = `Semester ${this.number}`;
  }
  if (this.name && this.number == null) {
    const match = this.name.match(/\d+/);
    if (match) {
      this.number = parseInt(match[0], 10);
    }
  }
});

// ─── Model (Next.js hot-reload safe) ─────────────────────────────────────────

const Semester: Model<ISemester> =
  mongoose.models.Semester ||
  mongoose.model<ISemester>("Semester", semesterSchema);

export default Semester;
