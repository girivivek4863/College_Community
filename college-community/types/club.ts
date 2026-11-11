export const CLUB_CATEGORIES = [
  "Tech",
  "Cultural",
  "Creative",
  "Sports",
] as const;

export type ClubCategory = (typeof CLUB_CATEGORIES)[number];

export interface ClubData {
  id: string;
  name: string;
  description: string;
  category: ClubCategory;
  bannerImageUrl: string;
  membershipCriteria?: string;
  memberCount: number;
  isMember?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ClubFormData {
  id?: string;
  name: string;
  description: string;
  category: ClubCategory;
  bannerImageUrl: string;
  membershipCriteria?: string;
}

