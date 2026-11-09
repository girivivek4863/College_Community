import mongoose, { Document, Model, Schema } from "mongoose";

export interface IBanner extends Document {
  imageUrl: string;
  altText: string;
  redirectLink?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<IBanner>(
  {
    imageUrl: {
      type: String,
      required: [true, "Banner image URL is required"],
      trim: true,
    },
    altText: {
      type: String,
      required: [true, "Alt text is required for accessibility"],
      trim: true,
    },
    redirectLink: {
      type: String,
      trim: true,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Banner: Model<IBanner> =
  mongoose.models.Banner ||
  mongoose.model<IBanner>("Banner", bannerSchema);

export default Banner;

