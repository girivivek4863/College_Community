import mongoose, { Document, Model, Schema, Types } from "mongoose";
import { DAYS_OF_WEEK, DayOfWeek } from "@/types/timetable";

export { DAYS_OF_WEEK, type DayOfWeek };

// ─── TypeScript Interfaces ───────────────────────────────────────────────────

export interface ITimetableClass {
  _id?: Types.ObjectId | string;
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
  startTime: string; // e.g. "09:00 AM" or "09:00"
  endTime: string;   // e.g. "09:55 AM" or "09:55"
}

export interface ITimetable extends Document {
  cohort: string;
  dayOfWeek: DayOfWeek;
  classes: ITimetableClass[];
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schemas ─────────────────────────────────────────────────────────────────

const timetableClassSchema = new Schema<ITimetableClass>(
  {
    subjectName: {
      type: String,
      required: [true, "Subject name is required"],
      trim: true,
    },
    subjectCode: {
      type: String,
      required: [true, "Subject code is required"],
      trim: true,
      uppercase: true,
    },
    facultyName: {
      type: String,
      required: [true, "Faculty name is required"],
      trim: true,
    },
    roomNumber: {
      type: String,
      required: [true, "Room or lab number is required"],
      trim: true,
    },
    startTime: {
      type: String,
      required: [true, "Start time is required"],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, "End time is required"],
      trim: true,
    },
  },
  { _id: true }
);

const timetableSchema = new Schema<ITimetable>(
  {
    cohort: {
      type: String,
      required: [true, "Cohort is required (e.g., CSE Sem 5 Section A)"],
      trim: true,
      index: true,
    },
    dayOfWeek: {
      type: String,
      required: [true, "Day of the week is required"],
      enum: {
        values: DAYS_OF_WEEK,
        message: "{VALUE} is not a valid weekday for timetable (Monday-Saturday)",
      },
      index: true,
    },
    classes: {
      type: [timetableClassSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index: Only one schedule per cohort per day
timetableSchema.index({ cohort: 1, dayOfWeek: 1 }, { unique: true });

// ─── Model Export (Next.js hot-reload safe) ───────────────────────────────────

const Timetable: Model<ITimetable> =
  mongoose.models.Timetable ||
  mongoose.model<ITimetable>("Timetable", timetableSchema);

export default Timetable;
