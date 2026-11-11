import mongoose, { Document, Model, Schema } from "mongoose";
import { CLUB_CATEGORIES, ClubCategory } from "@/types/club";

export { CLUB_CATEGORIES, type ClubCategory };

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface IClub extends Document {
  name: string;
  description: string;
  category: ClubCategory;
  bannerImageUrl: string;
  membershipCriteria?: string;
  members: string[]; // Clerk User IDs
  createdAt: Date;
  updatedAt: Date;
}

// ─── Mongoose Schema ──────────────────────────────────────────────────────────

const clubSchema = new Schema<IClub>(
  {
    name: {
      type: String,
      required: [true, "Club name is required"],
      unique: true,
      trim: true,
      maxlength: [100, "Club name cannot exceed 100 characters"],
      index: true,
    },
    description: {
      type: String,
      required: [true, "Club description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    category: {
      type: String,
      required: [true, "Club category is required"],
      enum: {
        values: CLUB_CATEGORIES,
        message: "{VALUE} is not a valid club category (Tech, Cultural, Creative, Sports)",
      },
      default: "Tech",
      index: true,
    },
    bannerImageUrl: {
      type: String,
      required: [true, "Club banner image URL is required"],
      trim: true,
    },
    membershipCriteria: {
      type: String,
      trim: true,
      default: "",
    },
    members: {
      type: [String],
      default: [],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Model Export (Next.js hot-reload safe) ───────────────────────────────────

const Club: Model<IClub> =
  mongoose.models.Club || mongoose.model<IClub>("Club", clubSchema);

export default Club;

