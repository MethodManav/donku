import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db/client";
import type {
  CategoryInfo,
  CategorySlug,
  CollectionInfo,
  CollectionSlug,
  HeroCampaign,
  Product,
  ProductColor,
  Size,
} from "@/types/store";
import type { InfoPageContent } from "@/data/policies";

export interface HomepageSectionConfig {
  id:
    | "hero"
    | "categories"
    | "latest_drops"
    | "featured_collections"
    | "bestsellers"
    | "brand_story"
    | "newsletter";
  label: string;
  visible: boolean;
  order: number;
}

export interface HomepageLayoutConfig {
  sections: HomepageSectionConfig[];
  featuredCollectionSlugs: string[];
  brandStory: {
    eyebrow: string;
    headline: string;
    bodyPrimary: string;
    bodySecondary: string;
    image: string;
    badgeText: string;
  };
}

export interface NavigationConfig {
  headerLinks: { label: string; href: string }[];
  footerShopLinks: { label: string; href: string }[];
  socialLinks: { instagram: string; youtube: string; x: string };
  locationText: string;
}

export interface GlobalSeoConfig {
  title: string;
  description: string;
  ogImage: string;
}

export interface StorefrontProduct extends Product {
  totalStock: number;
  featured: boolean;
  variants: Array<{
    id: string;
    size: Size;
    colorName: string;
    colorHex: string;
    sku: string;
    priceOverride: number | null;
    stockQty: number;
    available: boolean;
    imageUrl: string;
  }>;
}

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  short_description: string;
  description: string;
  category_slug: string;
  collection_slug: string;
  price: number;
  compare_at_price: number | null;
  status: string;
  featured: number;
  is_new_arrival: number;
  is_bestseller: number;
  badge: string | null;
  gsm: string | null;
  fit: string;
  model_note: string;
  fabric_details_json: string;
  wash_care_json: string;
  size_guide_type: "tops" | "bottoms" | "accessories";
  seo_title: string;
  seo_description: string;
  popularity_score: number;
  created_at: string;
}

interface VariantRow {
  id: string;
  product_id: string;
  size: string;
  color_name: string;
  color_hex: string;
  sku: string;
  price_override: number | null;
  stock_qty: number;
  image_url: string;
  available: number;
}

interface ImageRow {
  product_id: string;
  url: string;
  is_primary: number;
  sort_order: number;
}

const SIZE_ORDER: Size[] = ["XS", "S", "M", "L", "XL", "XXL"];

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function queryStorefrontProducts(options?: {
  includeDrafts?: boolean;
}): StorefrontProduct[] {
  const db = getDb();
  const statusClause = options?.includeDrafts
    ? "WHERE p.status != 'archived'"
    : "WHERE p.status = 'active'";

  const rows = db
    .prepare(
      `SELECT p.*, COALESCE(c.name, p.category_slug) as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       ${statusClause}
       ORDER BY p.created_at DESC`
    )
    .all() as (ProductRow & { category_name: string })[];

  if (rows.length === 0) return [];

  const images = db
    .prepare(
      `SELECT product_id, url, is_primary, sort_order
       FROM product_images
       ORDER BY is_primary DESC, sort_order ASC`
    )
    .all() as ImageRow[];

  const variants = db
    .prepare(
      `SELECT id, product_id, size, color_name, color_hex, sku, price_override, stock_qty, image_url, available
       FROM product_variants`
    )
    .all() as VariantRow[];

  const imageMap = new Map<string, string[]>();
  for (const img of images) {
    const arr = imageMap.get(img.product_id) ?? [];
    arr.push(img.url);
    imageMap.set(img.product_id, arr);
  }

  const variantMap = new Map<string, VariantRow[]>();
  for (const v of variants) {
    const arr = variantMap.get(v.product_id) ?? [];
    arr.push(v);
    variantMap.set(v.product_id, arr);
  }

  return rows.map((row) => {
    const prodImages = imageMap.get(row.id) ?? ["/images/prod-tee-bone.jpg"];
    const prodVariants = variantMap.get(row.id) ?? [];

    const colorGroup = new Map<
      string,
      { hex: string; images: Set<string> }
    >();
    const sizeSet = new Set<Size>();
    const sizeHasStock = new Map<Size, boolean>();
    let totalStock = 0;

    for (const v of prodVariants) {
      const sz = v.size as Size;
      sizeSet.add(sz);
      const isAvail = v.available === 1 && v.stock_qty > 0;
      if (isAvail) {
        sizeHasStock.set(sz, true);
        totalStock += v.stock_qty;
      } else if (!sizeHasStock.has(sz)) {
        sizeHasStock.set(sz, false);
      }

      const existingColor = colorGroup.get(v.color_name) ?? {
        hex: v.color_hex || "#141414",
        images: new Set<string>(),
      };
      if (v.image_url) existingColor.images.add(v.image_url);
      colorGroup.set(v.color_name, existingColor);
    }

    const colors: ProductColor[] =
      colorGroup.size > 0
        ? Array.from(colorGroup.entries()).map(([name, info]) => ({
            name,
            hex: info.hex,
            images: info.images.size > 0 ? Array.from(info.images) : undefined,
          }))
        : [{ name: "Obsidian Black", hex: "#141414" }];

    const sortedSizes: Size[] =
      sizeSet.size > 0
        ? Array.from(sizeSet).sort(
            (a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b)
          )
        : ["M"];

    const outOfStockSizes = sortedSizes.filter(
      (sz) => sizeHasStock.get(sz) === false
    );

    const badgeVal =
      row.badge === "New Arrival" ||
      row.badge === "Bestseller" ||
      row.badge === "Limited Drop" ||
      row.badge === "Archive"
        ? row.badge
        : undefined;

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      subtitle: row.subtitle,
      category: row.category_slug as CategorySlug,
      categoryLabel: row.category_name,
      collection: row.collection_slug as CollectionSlug,
      price: row.price,
      originalPrice: row.compare_at_price ?? undefined,
      images: prodImages,
      colors,
      sizes: sortedSizes,
      outOfStockSizes: outOfStockSizes.length > 0 ? outOfStockSizes : undefined,
      badge: badgeVal,
      isNewArrival: row.is_new_arrival === 1,
      isBestseller: row.is_bestseller === 1,
      featured: row.featured === 1,
      popularityScore: row.popularity_score,
      createdAt: row.created_at.slice(0, 10),
      inStock: totalStock > 0,
      totalStock,
      gsm: row.gsm ?? undefined,
      fit: row.fit,
      modelNote: row.model_note,
      description: row.description,
      fabricDetails: parseJsonSafe<string[]>(row.fabric_details_json, []),
      washCare: parseJsonSafe<string[]>(row.wash_care_json, []),
      sizeGuideType: row.size_guide_type,
      variants: prodVariants.map((v) => ({
        id: v.id,
        size: v.size as Size,
        colorName: v.color_name,
        colorHex: v.color_hex,
        sku: v.sku,
        priceOverride: v.price_override,
        stockQty: v.stock_qty,
        available: v.available === 1,
        imageUrl: v.image_url,
      })),
    };
  });
}

export async function getStorefrontProducts(): Promise<StorefrontProduct[]> {
  "use cache";
  cacheTag("storefront");
  cacheLife("minutes");
  return queryStorefrontProducts();
}

export async function getStorefrontProductBySlug(
  slug: string
): Promise<StorefrontProduct | undefined> {
  "use cache";
  cacheTag("storefront");
  cacheLife("minutes");
  const all = queryStorefrontProducts();
  return all.find((p) => p.slug === slug);
}

export async function getStorefrontCategories(): Promise<CategoryInfo[]> {
  "use cache";
  cacheTag("storefront");
  cacheLife("minutes");
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*, (
        SELECT COUNT(*) FROM products p
        WHERE p.category_slug = c.slug AND p.status = 'active'
      ) as product_count
      FROM categories c
      WHERE c.published = 1
      ORDER BY c.display_order ASC, c.name ASC`
    )
    .all() as Array<{
    slug: string;
    name: string;
    tagline: string;
    image: string;
    product_count: number;
  }>;

  return rows.map((r) => ({
    slug: r.slug as CategorySlug,
    name: r.name,
    tagline: r.tagline,
    image: r.image || "/images/prod-tee-bone.jpg",
    countLabel: `${String(r.product_count).padStart(2, "0")} Piece${r.product_count === 1 ? "" : "s"}`,
  }));
}

export async function getStorefrontCollections(): Promise<CollectionInfo[]> {
  "use cache";
  cacheTag("storefront");
  cacheLife("minutes");
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM collections
       WHERE published = 1
       ORDER BY display_order ASC, name ASC`
    )
    .all() as Array<{
    slug: string;
    name: string;
    season: string;
    tagline: string;
    description: string;
    image: string;
    hero_image: string;
  }>;

  return rows.map((r) => ({
    slug: r.slug as CollectionSlug,
    name: r.name,
    season: r.season,
    tagline: r.tagline,
    description: r.description,
    image: r.image || "/images/col-concrete-echoes.jpg",
    heroImage: r.hero_image || r.image || "/images/hero-1.jpg",
    featuredProductSlugs: [],
  }));
}

export function queryStorefrontConfig<T>(
  key: string,
  fallback: T,
  useDraft = false
): T {
  const db = getDb();
  const row = db
    .prepare(`SELECT value_json, draft_json FROM storefront_config WHERE key = ?`)
    .get(key) as { value_json: string; draft_json: string | null } | undefined;

  if (!row) return fallback;
  const raw = useDraft && row.draft_json ? row.draft_json : row.value_json;
  return parseJsonSafe<T>(raw, fallback);
}

export async function getStorefrontSettings(useDraft = false) {
  if (!useDraft) {
    return getCachedStorefrontSettings();
  }
  return readStorefrontSettingsDirect(true);
}

async function getCachedStorefrontSettings() {
  "use cache";
  cacheTag("storefront");
  cacheLife("minutes");
  return readStorefrontSettingsDirect(false);
}

function readStorefrontSettingsDirect(useDraft: boolean) {
  const announcements = queryStorefrontConfig<string[]>(
    "announcements",
    [],
    useDraft
  );
  const heroCampaigns = queryStorefrontConfig<HeroCampaign[]>(
    "hero_campaigns",
    [],
    useDraft
  );
  const homepageLayout = queryStorefrontConfig<HomepageLayoutConfig>(
    "homepage_layout",
    {
      sections: [],
      featuredCollectionSlugs: [],
      brandStory: {
        eyebrow: "Brand Identity · Built Different",
        headline: "Engineered Weight. Unapologetic Form.",
        bodyPrimary: "",
        bodySecondary: "",
        image: "/images/col-monolith-heavy.jpg",
        badgeText: "Atelier Mumbai · Est. India",
      },
    },
    useDraft
  );
  const navigation = queryStorefrontConfig<NavigationConfig>(
    "navigation",
    {
      headerLinks: [],
      footerShopLinks: [],
      socialLinks: {
        instagram: "https://instagram.com",
        youtube: "https://youtube.com",
        x: "https://x.com",
      },
      locationText: "Lower Parel, Mumbai · Shipping Pan-India",
    },
    useDraft
  );
  const infoPages = queryStorefrontConfig<Record<string, InfoPageContent>>(
    "info_pages",
    {},
    useDraft
  );
  const globalSeo = queryStorefrontConfig<GlobalSeoConfig>(
    "global_seo",
    {
      title: "DONKU — Built Different | Made To Last",
      description: "Architectural Indian luxury streetwear.",
      ogImage: "/images/hero-1.jpg",
    },
    useDraft
  );

  return {
    announcements,
    heroCampaigns,
    homepageLayout,
    navigation,
    infoPages,
    globalSeo,
  };
}
