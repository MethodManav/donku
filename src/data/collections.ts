import type { CollectionInfo, HeroCampaign } from "@/types/store";

export const ANNOUNCEMENTS: string[] = [
  "COMPLIMENTARY PAN-INDIA SHIPPING ON ORDERS ABOVE ₹2,999",
  "NEW DROP LIVE — CONCRETE ECHOES AW26 ARCHIVE",
  "USE CODE DONKU10 FOR 10% OFF YOUR FIRST ORDER",
  "DISPATCH WITHIN 24–48 HOURS · BUILT DIFFERENT | MADE TO LAST",
];

export const HERO_CAMPAIGNS: HeroCampaign[] = [
  {
    id: "concrete-echoes-aw26",
    eyebrow: "Drop 04 · Autumn / Winter",
    headline: "Built Different. Made To Last.",
    subheadline:
      "Architectural 500 GSM fleece, raw selvedge denim, and precision boxy cuts engineered in India.",
    ctaLabel: "Shop Latest Drop",
    ctaHref: "/collections/concrete-echoes",
    secondaryCtaLabel: "Explore All Pieces",
    secondaryCtaHref: "/categories/all",
    desktopImage: "/images/hero-1.jpg",
    mobileImage: "/images/hero-mobile-1.jpg",
    alignment: "left",
  },
  {
    id: "monolith-sunlit",
    eyebrow: "Editorial Lookbook",
    headline: "Heavyweight Minimalism.",
    subheadline:
      "Combed organic cotton jersey and enzyme-washed pigment silhouettes cut for effortless drape.",
    ctaLabel: "Shop Monolith 500",
    ctaHref: "/collections/monolith-500",
    secondaryCtaLabel: "View T-Shirts",
    secondaryCtaHref: "/categories/t-shirts",
    desktopImage: "/images/hero-2.jpg",
    mobileImage: "/images/col-monolith-heavy.jpg",
    alignment: "left",
  },
];

export const COLLECTIONS: CollectionInfo[] = [
  {
    slug: "concrete-echoes",
    name: "Concrete Echoes",
    season: "AW26 · Capsule 04",
    tagline: "Monolithic form meets everyday utility.",
    description:
      "Cut from custom-milled 500 GSM French terry and high-density technical twill. Designed around exaggerated shoulders, clean tonal hardware, and raw architectural proportions.",
    image: "/images/col-concrete-echoes.jpg",
    heroImage: "/images/hero-1.jpg",
    featuredProductSlugs: [
      "obsidian-technical-shell-jacket",
      "vault-500-washed-charcoal-hoodie",
      "pleated-slate-utility-cargo",
      "brutalist-boxy-bone-tee",
    ],
  },
  {
    slug: "monolith-500",
    name: "Monolith 500",
    season: "Core Heavyweight",
    tagline: "Zero compromises on fabric density.",
    description:
      "Our signature core uniform built on ultra-dense loop-back fleece and enzyme-washed bone and espresso tones that age with character.",
    image: "/images/col-monolith-heavy.jpg",
    heroImage: "/images/hero-2.jpg",
    featuredProductSlugs: [
      "monolith-bone-500-hoodie",
      "archive-espresso-crewneck",
      "obsidian-heavy-boxy-tee",
    ],
  },
  {
    slug: "raw-atelier",
    name: "Raw Atelier",
    season: "Denim & Tailoring",
    tagline: "Structured bottoms and layered overshirts.",
    description:
      "14oz Japanese-inspired wide-leg selvedge denim, tailored pleated cargos, and brushed canvas overshirts designed for clean proportion play.",
    image: "/images/prod-jeans-indigo.jpg",
    heroImage: "/images/hero-2.jpg",
    featuredProductSlugs: [
      "atelier-wide-selvedge-jeans",
      "ecru-twill-boxy-overshirt",
      "contour-cargo-pant-obsidian",
    ],
  },
  {
    slug: "night-shift",
    name: "Night Shift",
    season: "Essential Objects",
    tagline: "Daily uniform tees, outerwear & carry.",
    description:
      "Refined monochrome staples and heavyweight accessories built to anchor your rotation across seasons.",
    image: "/images/prod-accessories-set.jpg",
    heroImage: "/images/hero-1.jpg",
    featuredProductSlugs: [
      "donku-utility-carry-kit",
      "midnight-cropped-work-jacket",
      "slate-double-knit-crewneck",
    ],
  },
];

export function getCollectionBySlug(slug: string): CollectionInfo | undefined {
  return COLLECTIONS.find((col) => col.slug === slug);
}
