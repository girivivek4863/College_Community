import mongoose, { Document, Model, Schema, Types } from "mongoose";

// ─── Time Slot Interface ──────────────────────────────────────────────────────

export interface ITimeSlot {
  startTime: string; // e.g. "09:00"
  endTime: string;   // e.g. "09:55"
}

// ─── Class Entry Interface ────────────────────────────────────────────────────

export interface IWeeklyClass {
  _id?: Types.ObjectId | string;
  slotIndex: number;      // 0-7, which predefined slot this belongs to
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  facultyName: string;
  roomNumber: string;
}

// ─── Day Schedule Interface ───────────────────────────────────────────────────

export interface IDaySchedule {
  timeSlots?: ITimeSlot[];
  classes: IWeeklyClass[];
}

// ─── Weekly Timetable Interface ───────────────────────────────────────────────

export interface IWeeklyTimetable extends Document {
  // Canonical IDs (source of truth)
  sectionId: Types.ObjectId;
  semesterId: Types.ObjectId;
  courseId: Types.ObjectId;
  departmentId: Types.ObjectId;

  // Human-readable cohort key for display & student lookup
  // e.g. "BTech > CSE > Semester 5 > Section A"
  cohortKey: string;

  // Predefined time slots (admin-editable, 8 slots by default)
  timeSlots: ITimeSlot[];

  // Weekly schedule: Mon-Fri
  monday: IDaySchedule;
  tuesday: IDaySchedule;
  wednesday: IDaySchedule;
  thursday: IDaySchedule;
  friday: IDaySchedule;

  createdAt: Date;
  updatedAt: Date;
}

// ─── Default Time Slots ───────────────────────────────────────────────────────

export const DEFAULT_TIME_SLOTS: ITimeSlot[] = [
  { startTime: "09:00", endTime: "09:55" },
  { startTime: "09:55", endTime: "10:50" },
  { startTime: "11:00", endTime: "11:55" },
  { startTime: "11:55", endTime: "12:50" },
  { startTime: "13:20", endTime: "14:15" },
  { startTime: "14:15", endTime: "15:10" },
  { startTime: "15:10", endTime: "16:05" },
  { startTime: "16:05", endTime: "17:00" },
];

// ─── Sub-Schemas ─────────────────────────────────────────────────────────────

const timeSlotSchema = new Schema<ITimeSlot>(
  {
    startTime: {
      type: String,
      required: false,
      default: "00:00",
      trim: true,
      set: (v: string) => (typeof v === "string" && v.trim() ? v.trim() : "00:00"),
    },
    endTime: {
      type: String,
      required: false,
      default: "00:00",
      trim: true,
      set: (v: string) => (typeof v === "string" && v.trim() ? v.trim() : "00:00"),
    },
  },
  { _id: false }
);

const weeklyClassSchema = new Schema<IWeeklyClass>(
  {
    slotIndex: { type: Number, required: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    subjectName: { type: String, required: true, trim: true },
    subjectCode: { type: String, required: true, trim: true, uppercase: true },
    facultyName: { type: String, required: true, trim: true },
    roomNumber: { type: String, required: true, trim: true },
  },
  { _id: true }
);

const dayScheduleSchema = new Schema<IDaySchedule>(
  {
    timeSlots: { type: [timeSlotSchema], default: undefined },
    classes: { type: [weeklyClassSchema], default: [] },
  },
  { _id: false }
);

// ─── Main Schema ─────────────────────────────────────────────────────────────

const weeklyTimetableSchema = new Schema<IWeeklyTimetable>(
  {
    sectionId: {
      type: Schema.Types.ObjectId,
      ref: "Section",
      required: [true, "Section ID is required"],
      index: true,
    },
    semesterId: {
      type: Schema.Types.ObjectId,
      ref: "Semester",
      required: [true, "Semester ID is required"],
      index: true,
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course ID is required"],
      index: true,
    },
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      required: [true, "Department ID is required"],
      index: true,
    },
    cohortKey: {
      type: String,
      required: [true, "Cohort key is required"],
      trim: true,
      index: true,
    },
    timeSlots: {
      type: [timeSlotSchema],
      default: DEFAULT_TIME_SLOTS,
    },
    monday: { type: dayScheduleSchema, default: { classes: [] } },
    tuesday: { type: dayScheduleSchema, default: { classes: [] } },
    wednesday: { type: dayScheduleSchema, default: { classes: [] } },
    thursday: { type: dayScheduleSchema, default: { classes: [] } },
    friday: { type: dayScheduleSchema, default: { classes: [] } },
  },
  { timestamps: true }
);

// One weekly timetable per section
weeklyTimetableSchema.index({ sectionId: 1 }, { unique: true });

// ─── Model Export ─────────────────────────────────────────────────────────────

const WeeklyTimetable: Model<IWeeklyTimetable> =
  mongoose.models.WeeklyTimetable ||
  mongoose.model<IWeeklyTimetable>("WeeklyTimetable", weeklyTimetableSchema);

export default WeeklyTimetable;
