export type Size = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export type CategorySlug =
  | "t-shirts"
  | "shirts"
  | "hoodies"
  | "sweatshirts"
  | "jackets"
  | "jeans"
  | "cargos"
  | "accessories";

export type CollectionSlug =
  | "concrete-echoes"
  | "monolith-500"
  | "raw-atelier"
  | "night-shift";

export interface ProductColor {
  name: string;
  hex: string;
  images?: string[];
}

export interface SizeMeasurement {
  size: Size;
  chest: string;
  shoulder: string;
  length: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: CategorySlug;
  categoryLabel: string;
  collection: CollectionSlug;
  price: number;
  originalPrice?: number;
  images: string[];
  colors: ProductColor[];
  sizes: Size[];
  outOfStockSizes?: Size[];
  badge?: "New Arrival" | "Bestseller" | "Limited Drop" | "Archive";
  isNewArrival?: boolean;
  isBestseller?: boolean;
  popularityScore: number;
  createdAt: string;
  inStock: boolean;
  gsm?: string;
  fit: string;
  modelNote: string;
  description: string;
  fabricDetails: string[];
  washCare: string[];
  sizeGuideType: "tops" | "bottoms" | "accessories";
}

export interface CategoryInfo {
  slug: CategorySlug;
  name: string;
  tagline: string;
  image: string;
  countLabel: string;
}

export interface CollectionInfo {
  slug: CollectionSlug;
  name: string;
  season: string;
  tagline: string;
  description: string;
  image: string;
  heroImage: string;
  featuredProductSlugs: string[];
}

export interface HeroCampaign {
  id: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  desktopImage: string;
  mobileImage: string;
  alignment: "left" | "center";
}

export interface CartItem {
  id: string; // composite: `${productId}_${size}_${colorName}`
  productId: string;
  slug: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  size: Size;
  color: ProductColor;
  quantity: number;
  categoryLabel: string;
}

export interface OrderDraft {
  email: string;
  phone: string;
  fullName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  paymentMethod: "upi" | "card" | "cod";
}
