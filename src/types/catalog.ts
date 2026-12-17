export const BAG_CATEGORIES = [
  'Totes',
  'Crossbody',
  'Briefcases',
  'Weekenders',
  'Bucket & Hobo',
  'Backpacks',
  'Small Goods',
] as const;

export type BagCategory = (typeof BAG_CATEGORIES)[number];

export const AVAILABILITY_OPTIONS = [
  'In Stock',
  'Made to Order',
  'Limited Run',
  'Sold Out',
  'Archived',
] as const;

export type AvailabilityStatus = (typeof AVAILABILITY_OPTIONS)[number];

export type VisibilityMode = 'public' | 'private';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP';

export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  nameMaxLength: 120,
  skuMaxLength: 32,
  skuPattern: /^[a-zA-Z0-9_-]+$/,
  leatherTypeMaxLength: 80,
  colorNameMaxLength: 48,
  colorHexPattern: /^#[0-9a-fA-F]{6}$/,
  maxPrice: 500000,
  dimensionsMaxLength: 64,
  weightMaxLength: 32,
  hardwareMaxLength: 64,
  liningMaxLength: 64,
  imageUrlMaxLength: 350000,
  descriptionMaxLength: 1500,
  craftNotesMaxLength: 600,
  brandNameMaxLength: 80,
  taglineMaxLength: 140,
  originCityMaxLength: 80,
  craftStatementMaxLength: 600,
} as const;

export interface BagItem {
  id: string;
  ownerId: string;
  name: string;
  sku: string;
  category: BagCategory;
  leatherType: string;
  colorName: string;
  colorHex: string;
  price: number;
  dimensions: string;
  weight: string;
  hardware: string;
  lining: string;
  availability: AvailabilityStatus;
  visibility: VisibilityMode;
  imageUrl: string;
  description: string;
  craftNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudioProfile {
  ownerId: string;
  brandName: string;
  tagline: string;
  originCity: string;
  currency: CurrencyCode;
  craftStatement: string;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BagFormValues {
  name: string;
  sku: string;
  category: BagCategory;
  leatherType: string;
  colorName: string;
  colorHex: string;
  price: string;
  dimensions: string;
  weight: string;
  hardware: string;
  lining: string;
  availability: AvailabilityStatus;
  visibility: VisibilityMode;
  imageUrl: string;
  description: string;
  craftNotes: string;
}
