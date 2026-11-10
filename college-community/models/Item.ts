import mongoose, { Document, Model, Schema } from "mongoose";
import { ITEM_STATUSES, ItemStatus, ITEM_CATEGORIES, ItemCategory } from "@/types/item";

export { ITEM_STATUSES, type ItemStatus, ITEM_CATEGORIES, type ItemCategory };

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface IItem extends Document {
  title: string;
  description: string;
  status: ItemStatus;
  category: ItemCategory;
  location: string;
  imageUrl: string;
  reportedBy: string;
  reportedById?: string;
  contactInfo?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Mongoose Schema ──────────────────────────────────────────────────────────

const itemSchema = new Schema<IItem>(
  {
    title: {
      type: String,
      required: [true, "Item title is required"],
      trim: true,
      maxlength: [120, "Title cannot exceed 120 characters"],
    },
    description: {
      type: String,
      required: [true, "Item description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      required: [true, "Status is required ('Lost', 'Found', 'Resolved')"],
      enum: {
        values: ITEM_STATUSES,
        message: "{VALUE} is not a valid status",
      },
      default: "Lost",
      index: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: ITEM_CATEGORIES,
        message: "{VALUE} is not a valid category",
      },
      default: "Other",
      index: true,
    },
    location: {
      type: String,
      required: [true, "Location where item was lost or found is required"],
      trim: true,
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    reportedBy: {
      type: String,
      required: [true, "Reporter name or identifier is required"],
      trim: true,
    },
    reportedById: {
      type: String,
      trim: true,
      index: true,
    },
    contactInfo: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Composite index for fast filtering of active items by category sorted by recency
itemSchema.index({ status: 1, category: 1, createdAt: -1 });

// ─── Model Export (Next.js hot-reload safe) ───────────────────────────────────

const Item: Model<IItem> =
  mongoose.models.Item || mongoose.model<IItem>("Item", itemSchema);

export default Item;

