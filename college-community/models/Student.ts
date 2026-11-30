import mongoose, { Document, Model, Schema, Types } from "mongoose";
import {
  STUDENT_VERIFICATION_STATUSES,
  type StudentVerificationStatus,
} from "@/lib/student-verification";

export type { StudentVerificationStatus };

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface IStudent extends Document {
  clerkId: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  rollNumber?: string;
  mobileNumber?: string;
  branch?: string;
  yearOrSemester?: string;
  departmentId?: Types.ObjectId;
  courseId?: Types.ObjectId;
  semesterId?: Types.ObjectId;
  sectionId?: Types.ObjectId;
  isOnboarded: boolean;
  role: "student";
  // Expanded Profile Fields
  isVerified: boolean;
  verificationStatus: StudentVerificationStatus;
  idCardUrl?: string;
  idCardBackUrl?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  studentId?: string;
  universityRollNo?: string;
  classRollNo?: string;
  personalEmail?: string;
  officialEmail?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const studentSchema = new Schema<IStudent>(
  {
    clerkId: {
      type: String,
      required: [true, "Clerk User ID is required"],
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
      trim: true,
    },
    rollNumber: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
      index: true,
    },
    mobileNumber: {
      type: String,
      trim: true,
    },
    branch: {
      type: String,
      trim: true,
    },
    yearOrSemester: {
      type: String,
      trim: true,
    },
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      index: true,
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      index: true,
    },
    semesterId: {
      type: Schema.Types.ObjectId,
      ref: "Semester",
      index: true,
    },
    sectionId: {
      type: Schema.Types.ObjectId,
      ref: "Section",
      index: true,
    },
    isOnboarded: {
      type: Boolean,
      default: false,
      index: true,
    },
    role: {
      type: String,
      default: "student",
      enum: ["student"],
    },
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: [...STUDENT_VERIFICATION_STATUSES],
      default: "unverified",
      index: true,
    },
    idCardUrl: {
      type: String,
      trim: true,
    },
    idCardBackUrl: {
      type: String,
      trim: true,
      default: "",
    },
    dob: {
      type: String,
      trim: true,
    },
    gender: {
      type: String,
      trim: true,
    },
    bloodGroup: {
      type: String,
      trim: true,
    },
    studentId: {
      type: String,
      trim: true,
    },
    universityRollNo: {
      type: String,
      trim: true,
    },
    classRollNo: {
      type: String,
      trim: true,
    },
    personalEmail: {
      type: String,
      trim: true,
    },
    officialEmail: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Model (Next.js hot-reload safe) ─────────────────────────────────────────

if (mongoose.models.Student) {
  const existingPaths = (mongoose.models.Student as { schema?: { paths?: Record<string, unknown> } }).schema?.paths;
  if (
    !existingPaths?.avatar ||
    !existingPaths?.idCardUrl ||
    !existingPaths?.idCardBackUrl ||
    !existingPaths?.verificationStatus
  ) {
    delete (mongoose.models as Record<string, unknown>).Student;
  }
}

const Student: Model<IStudent> =
  mongoose.models.Student ||
  mongoose.model<IStudent>("Student", studentSchema);

export default Student;
