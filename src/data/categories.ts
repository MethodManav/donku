import type { CategoryInfo } from "@/types/store";

export const CATEGORIES: CategoryInfo[] = [
  {
    slug: "t-shirts",
    name: "T-Shirts",
    tagline: "260 GSM Boxy Jersey",
    image: "/images/prod-tee-bone.jpg",
    countLabel: "02 Pieces",
  },
  {
    slug: "shirts",
    name: "Shirts",
    tagline: "Structured Overshirts",
    image: "/images/prod-shirt-ecru.jpg",
    countLabel: "02 Pieces",
  },
  {
    slug: "hoodies",
    name: "Hoodies",
    tagline: "500 GSM French Terry",
    image: "/images/prod-hoodie-charcoal.jpg",
    countLabel: "03 Pieces",
  },
  {
    slug: "sweatshirts",
    name: "Sweatshirts",
    tagline: "Pigment Washed Fleece",
    image: "/images/prod-sweatshirt-espresso.jpg",
    countLabel: "02 Pieces",
  },
  {
    slug: "jackets",
    name: "Jackets",
    tagline: "Technical Outerwear",
    image: "/images/col-concrete-echoes.jpg",
    countLabel: "02 Pieces",
  },
  {
    slug: "jeans",
    name: "Jeans",
    tagline: "14oz Selvedge Denim",
    image: "/images/prod-jeans-indigo.jpg",
    countLabel: "02 Pieces",
  },
  {
    slug: "cargos",
    name: "Cargos",
    tagline: "Wide Utility Silhouettes",
    image: "/images/prod-cargo-slate.jpg",
    countLabel: "02 Pieces",
  },
  {
    slug: "accessories",
    name: "Accessories",
    tagline: "Objects & Carry",
    image: "/images/prod-accessories-set.jpg",
    countLabel: "01 Piece",
  },
];

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  return CATEGORIES.find((cat) => cat.slug === slug);
}
