import mongoose, { Document, Model, Schema, Types } from "mongoose";

// ─── Scope Types ──────────────────────────────────────────────────────────────

export type OverrideScopeType = "all" | "department" | "cohort";

export interface IOverrideScope {
  type: OverrideScopeType;
  // For department-scoped overrides
  departmentId?: Types.ObjectId;
  departmentName?: string;
  // For cohort-scoped overrides
  sectionId?: Types.ObjectId;
  cohortKey?: string;
}

// ─── Override Types ───────────────────────────────────────────────────────────

export type OverrideType = "holiday" | "day_schedule" | "slot_schedule";

// ─── Override Class (same shape as a timetable class) ────────────────────────

export interface IOverrideClass {
  _id?: Types.ObjectId | string;
  slotIndex?: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
}

// ─── Main Interface ───────────────────────────────────────────────────────────

export interface ITimetableOverride extends Document {
  // The specific calendar date this override applies to
  date: Date;

  // Scope: who does it apply to?
  scope: IOverrideScope;

  // What kind of override?
  overrideType: OverrideType;

  // For holidays: a text description shown to students
  description?: string;

  // For day_schedule: replace the entire day's schedule with these classes
  // For slot_schedule: only the matching slot(s) are replaced
  replacementClasses?: IOverrideClass[];

  // For slot_schedule only: the specific time slot being overridden
  targetSlot?: { startTime: string; endTime: string };

  createdAt: Date;
  updatedAt: Date;
}

// ─── Sub-Schemas ─────────────────────────────────────────────────────────────

const overrideScopeSchema = new Schema<IOverrideScope>(
  {
    type: {
      type: String,
      required: true,
      enum: ["all", "department", "cohort"],
    },
    departmentId: { type: Schema.Types.ObjectId, ref: "Department" },
    departmentName: { type: String, trim: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "Section" },
    cohortKey: { type: String, trim: true },
  },
  { _id: false }
);

const overrideClassSchema = new Schema<IOverrideClass>(
  {
    slotIndex: { type: Number },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    subjectName: { type: String, required: true, trim: true },
    subjectCode: { type: String, required: true, trim: true, uppercase: true },
    facultyName: { type: String, required: true, trim: true },
    roomNumber: { type: String, required: true, trim: true },
  },
  { _id: true }
);

// ─── Main Schema ─────────────────────────────────────────────────────────────

const timetableOverrideSchema = new Schema<ITimetableOverride>(
  {
    date: {
      type: Date,
      required: [true, "Override date is required"],
      index: true,
    },
    scope: {
      type: overrideScopeSchema,
      required: [true, "Override scope is required"],
    },
    overrideType: {
      type: String,
      required: [true, "Override type is required"],
      enum: ["holiday", "day_schedule", "slot_schedule"],
      index: true,
    },
    description: {
      type: String,
      trim: true,
    },
    replacementClasses: {
      type: [overrideClassSchema],
      default: undefined,
    },
    targetSlot: {
      type: new Schema(
        {
          startTime: { type: String, trim: true },
          endTime: { type: String, trim: true },
        },
        { _id: false }
      ),
    },
  },
  { timestamps: true }
);

// Index for fast lookup: given a date, find all applicable overrides
timetableOverrideSchema.index({ date: 1, "scope.type": 1 });

// ─── Model Export ─────────────────────────────────────────────────────────────

const TimetableOverride: Model<ITimetableOverride> =
  mongoose.models.TimetableOverride ||
  mongoose.model<ITimetableOverride>("TimetableOverride", timetableOverrideSchema);

export default TimetableOverride;
