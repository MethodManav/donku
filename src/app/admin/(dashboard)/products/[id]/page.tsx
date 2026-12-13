import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db/client";
import {
  ProductEditor,
  type ProductEditorInitial,
} from "@/components/admin/ProductEditor";

async function EditProductLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();

  const row = db.prepare(`SELECT * FROM products WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;

  if (!row) {
    notFound();
  }

  const images = db
    .prepare(
      `SELECT url, is_primary FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC`
    )
    .all(id) as { url: string; is_primary: number }[];

  const variants = db
    .prepare(`SELECT * FROM product_variants WHERE product_id = ?`)
    .all(id) as Array<{
    id: string;
    size: string;
    color_name: string;
    color_hex: string;
    sku: string;
    barcode: string;
    price_override: number | null;
    stock_qty: number;
    low_stock_threshold: number;
    image_url: string;
    available: number;
  }>;

  const parseArr = (raw: unknown): string[] => {
    try {
      const parsed = JSON.parse(String(raw || "[]"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const initial: ProductEditorInitial = {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    subtitle: String(row.subtitle || ""),
    shortDescription: String(row.short_description || ""),
    description: String(row.description || ""),
    brand: String(row.brand || "DONKU"),
    categorySlug: String(row.category_slug),
    collectionSlug: String(row.collection_slug || ""),
    tags: parseArr(row.tags_json).join(", "),
    price: Number(row.price),
    compareAtPrice: row.compare_at_price ? String(row.compare_at_price) : "",
    costPrice: row.cost_price !== null && row.cost_price !== undefined ? String(row.cost_price) : "",
    status: row.status as "draft" | "active" | "archived",
    featured: Number(row.featured) === 1,
    isNewArrival: Number(row.is_new_arrival) === 1,
    isBestseller: Number(row.is_bestseller) === 1,
    badge: row.badge ? String(row.badge) : "",
    gsm: row.gsm ? String(row.gsm) : "",
    fit: String(row.fit || ""),
    modelNote: String(row.model_note || ""),
    fabricDetails: parseArr(row.fabric_details_json).join("\n"),
    washCare: parseArr(row.wash_care_json).join("\n"),
    sizeGuideType:
      (row.size_guide_type as "tops" | "bottoms" | "accessories") || "tops",
    seoTitle: String(row.seo_title || ""),
    seoDescription: String(row.seo_description || ""),
    images:
      images.length > 0
        ? images.map((im) => ({ url: im.url, isPrimary: im.is_primary === 1 }))
        : [{ url: "/images/prod-tee-bone.jpg", isPrimary: true }],
    variants: variants.map((v) => ({
      id: v.id,
      size: v.size,
      colorName: v.color_name,
      colorHex: v.color_hex,
      sku: v.sku,
      barcode: v.barcode || "",
      priceOverride: v.price_override ? String(v.price_override) : "",
      stockQty: v.stock_qty,
      lowStockThreshold: v.low_stock_threshold,
      imageUrl: v.image_url || "",
      available: v.available === 1,
    })),
  };

  return <ProductEditor mode="edit" initial={initial} />;
}

export default function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-xs text-neutral-500">
          Loading product editor...
        </div>
      }
    >
      <EditProductLoader params={params} />
    </Suspense>
  );
}
