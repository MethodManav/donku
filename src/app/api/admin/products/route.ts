import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const variantInputSchema = z.object({
  id: z.string().optional(),
  size: z.string().min(1),
  colorName: z.string().min(1),
  colorHex: z.string().default("#141414"),
  sku: z.string().min(1),
  barcode: z.string().optional().default(""),
  priceOverride: z.number().int().positive().nullable().optional(),
  stockQty: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  imageUrl: z.string().optional().default(""),
  available: z.boolean().default(true),
});

const createProductSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  subtitle: z.string().optional().default(""),
  shortDescription: z.string().optional().default(""),
  description: z.string().optional().default(""),
  brand: z.string().optional().default("DONKU"),
  categorySlug: z.string().min(1),
  collectionSlug: z.string().optional().default(""),
  price: z.number().int().positive(),
  compareAtPrice: z.number().int().positive().nullable().optional(),
  costPrice: z.number().int().nonnegative().nullable().optional(),
  currency: z.string().default("INR"),
  status: z.enum(["draft", "active", "archived"]).default("draft"),
  featured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  badge: z.string().nullable().optional(),
  gsm: z.string().nullable().optional(),
  fit: z.string().optional().default("Oversized Boxy Fit"),
  modelNote: z.string().optional().default(""),
  fabricDetails: z.array(z.string()).default([]),
  washCare: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  sizeGuideType: z.enum(["tops", "bottoms", "accessories"]).default("tops"),
  seoTitle: z.string().optional().default(""),
  seoDescription: z.string().optional().default(""),
  images: z.array(z.object({ url: z.string().min(1), isPrimary: z.boolean().optional() })).default([]),
  variants: z.array(variantInputSchema).min(1, "Add at least one variant"),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi("products", "read");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = searchParams.get("category") || "";
  const collection = searchParams.get("collection") || "";
  const status = searchParams.get("status") || "";
  const availability = searchParams.get("availability") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || "20")));

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*,
        COALESCE(c.name, p.category_slug) as category_name,
        COALESCE(col.name, p.collection_slug) as collection_name,
        (SELECT url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) as primary_image,
        (SELECT COALESCE(SUM(stock_qty), 0) FROM product_variants WHERE product_id = p.id) as total_stock,
        (SELECT COUNT(*) FROM product_variants WHERE product_id = p.id) as variant_count,
        (SELECT sku FROM product_variants WHERE product_id = p.id LIMIT 1) as primary_sku
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       LEFT JOIN collections col ON col.slug = p.collection_slug`
    )
    .all() as Array<{
    id: string;
    slug: string;
    name: string;
    subtitle: string;
    category_slug: string;
    category_name: string;
    collection_slug: string;
    collection_name: string;
    price: number;
    compare_at_price: number | null;
    cost_price: number | null;
    status: string;
    featured: number;
    is_new_arrival: number;
    is_bestseller: number;
    primary_image: string | null;
    total_stock: number;
    variant_count: number;
    primary_sku: string | null;
    created_at: string;
    updated_at: string;
  }>;

  let filtered = rows.filter((r) => {
    if (category && r.category_slug !== category) return false;
    if (collection && r.collection_slug !== collection) return false;
    if (status && r.status !== status) return false;
    if (availability === "in_stock" && r.total_stock <= 0) return false;
    if (availability === "low_stock" && (r.total_stock <= 0 || r.total_stock > 10)) return false;
    if (availability === "out_of_stock" && r.total_stock > 0) return false;
    if (q) {
      const hay = `${r.name} ${r.slug} ${r.primary_sku ?? ""} ${r.category_name} ${r.collection_name}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered = filtered.sort((a, b) => {
    if (sort === "price_asc") return a.price - b.price;
    if (sort === "price_desc") return b.price - a.price;
    if (sort === "stock_asc") return a.total_stock - b.total_stock;
    if (sort === "name_asc") return a.name.localeCompare(b.name);
    return b.created_at.localeCompare(a.created_at);
  });

  const total = filtered.length;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return NextResponse.json({
    products: paginated,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("products", "write");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const now = new Date().toISOString();
    const productId = generateId("prod");

    const createTx = db.transaction(() => {
      db.prepare(
        `INSERT INTO products (
          id, slug, name, subtitle, short_description, description, brand,
          category_slug, collection_slug, price, compare_at_price, cost_price, currency,
          status, featured, is_new_arrival, is_bestseller, badge, gsm, fit, model_note,
          fabric_details_json, wash_care_json, tags_json, size_guide_type,
          seo_title, seo_description, popularity_score, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 75, ?, ?)`
      ).run(
        productId,
        d.slug,
        d.name,
        d.subtitle,
        d.shortDescription || d.subtitle,
        d.description,
        d.brand,
        d.categorySlug,
        d.collectionSlug,
        d.price,
        d.compareAtPrice ?? null,
        d.costPrice ?? null,
        d.currency,
        d.status,
        d.featured ? 1 : 0,
        d.isNewArrival ? 1 : 0,
        d.isBestseller ? 1 : 0,
        d.badge ?? null,
        d.gsm ?? null,
        d.fit,
        d.modelNote,
        JSON.stringify(d.fabricDetails),
        JSON.stringify(d.washCare),
        JSON.stringify(d.tags),
        d.sizeGuideType,
        d.seoTitle || `${d.name} | DONKU`,
        d.seoDescription || d.description.slice(0, 155),
        now,
        now
      );

      const imagesToInsert =
        d.images.length > 0
          ? d.images
          : [{ url: "/images/prod-tee-bone.jpg", isPrimary: true }];

      const insertImg = db.prepare(
        `INSERT INTO product_images (id, product_id, url, is_primary, sort_order)
         VALUES (?, ?, ?, ?, ?)`
      );
      imagesToInsert.forEach((img, idx) => {
        insertImg.run(
          generateId("img"),
          productId,
          img.url,
          img.isPrimary || idx === 0 ? 1 : 0,
          idx
        );
      });

      const insertVar = db.prepare(
        `INSERT INTO product_variants (
          id, product_id, size, color_name, color_hex, sku, barcode,
          price_override, stock_qty, low_stock_threshold, image_url, available
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const insertInvTx = db.prepare(
        `INSERT INTO inventory_transactions (
          id, product_id, variant_id, sku, delta, previous_qty, new_qty,
          reason, reference_type, reference_id, actor_id, actor_name, created_at
        ) VALUES (?, ?, ?, ?, ?, 0, ?, 'Initial product creation', 'product_create', ?, ?, ?, ?)`
      );

      for (const v of d.variants) {
        const variantId = generateId("var");
        insertVar.run(
          variantId,
          productId,
          v.size,
          v.colorName,
          v.colorHex,
          v.sku.trim().toUpperCase(),
          v.barcode,
          v.priceOverride ?? null,
          v.stockQty,
          v.lowStockThreshold,
          v.imageUrl || imagesToInsert[0].url,
          v.available ? 1 : 0
        );

        insertInvTx.run(
          generateId("tx"),
          productId,
          variantId,
          v.sku.trim().toUpperCase(),
          v.stockQty,
          v.stockQty,
          productId,
          auth.session.id,
          auth.session.name,
          now
        );
      }
    });

    createTx();

    recordAuditLog({
      actor: auth.session,
      action: "product.created",
      resourceType: "product",
      resourceId: productId,
      newValue: { name: d.name, slug: d.slug, price: d.price, status: d.status },
    });

    revalidateStorefront();

    return NextResponse.json({ id: productId, slug: d.slug }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unable to create product";
    const status = msg.includes("UNIQUE") ? 409 : 400;
    return NextResponse.json(
      { error: status === 409 ? "Product slug or SKU already exists" : msg },
      { status }
    );
  }
}
