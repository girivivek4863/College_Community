export const ITEM_STATUSES = ["Lost", "Found", "Resolved"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const ITEM_CATEGORIES = [
  "Electronics",
  "Keys",
  "Wallets",
  "Books",
  "Other",
] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export interface ItemData {
  id: string;
  title: string;
  description: string;
  status: ItemStatus;
  category: ItemCategory;
  location: string;
  imageUrl: string;
  reportedBy: string;
  reportedById?: string;
  contactInfo?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemInput {
  title: string;
  description: string;
  status: "Lost" | "Found";
  category: ItemCategory;
  location: string;
  imageUrl?: string;
  contactInfo?: string;
}

