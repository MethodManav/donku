import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/).optional(),
  subtitle: z.string().optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional(),
  brand: z.string().optional(),
  categorySlug: z.string().min(1).optional(),
  collectionSlug: z.string().optional(),
  price: z.number().int().positive().optional(),
  compareAtPrice: z.number().int().positive().nullable().optional(),
  costPrice: z.number().int().nonnegative().nullable().optional(),
  status: z.enum(["draft", "active", "archived"]).optional(),
  featured: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  badge: z.string().nullable().optional(),
  gsm: z.string().nullable().optional(),
  fit: z.string().optional(),
  modelNote: z.string().optional(),
  fabricDetails: z.array(z.string()).optional(),
  washCare: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  sizeGuideType: z.enum(["tops", "bottoms", "accessories"]).optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  images: z
    .array(z.object({ url: z.string().min(1), isPrimary: z.boolean().optional() }))
    .optional(),
  variants: z
    .array(
      z.object({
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
      })
    )
    .optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("products", "read");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const product = db.prepare(`SELECT * FROM products WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const images = db
    .prepare(
      `SELECT id, url, is_primary, sort_order FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC`
    )
    .all(id);

  const variants = db
    .prepare(`SELECT * FROM product_variants WHERE product_id = ?`)
    .all(id);

  return NextResponse.json({ product, images, variants });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("products", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const existing = db.prepare(`SELECT * FROM products WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const now = new Date().toISOString();

    const updateTx = db.transaction(() => {
      db.prepare(
        `UPDATE products SET
          name = COALESCE(?, name),
          slug = COALESCE(?, slug),
          subtitle = COALESCE(?, subtitle),
          short_description = COALESCE(?, short_description),
          description = COALESCE(?, description),
          brand = COALESCE(?, brand),
          category_slug = COALESCE(?, category_slug),
          collection_slug = COALESCE(?, collection_slug),
          price = COALESCE(?, price),
          compare_at_price = ?,
          cost_price = ?,
          status = COALESCE(?, status),
          featured = COALESCE(?, featured),
          is_new_arrival = COALESCE(?, is_new_arrival),
          is_bestseller = COALESCE(?, is_bestseller),
          badge = ?,
          gsm = ?,
          fit = COALESCE(?, fit),
          model_note = COALESCE(?, model_note),
          fabric_details_json = COALESCE(?, fabric_details_json),
          wash_care_json = COALESCE(?, wash_care_json),
          tags_json = COALESCE(?, tags_json),
          size_guide_type = COALESCE(?, size_guide_type),
          seo_title = COALESCE(?, seo_title),
          seo_description = COALESCE(?, seo_description),
          updated_at = ?
        WHERE id = ?`
      ).run(
        d.name ?? null,
        d.slug ?? null,
        d.subtitle ?? null,
        d.shortDescription ?? null,
        d.description ?? null,
        d.brand ?? null,
        d.categorySlug ?? null,
        d.collectionSlug ?? null,
        d.price ?? null,
        d.compareAtPrice !== undefined ? d.compareAtPrice : existing.compare_at_price,
        d.costPrice !== undefined ? d.costPrice : existing.cost_price,
        d.status ?? null,
        d.featured !== undefined ? (d.featured ? 1 : 0) : null,
        d.isNewArrival !== undefined ? (d.isNewArrival ? 1 : 0) : null,
        d.isBestseller !== undefined ? (d.isBestseller ? 1 : 0) : null,
        d.badge !== undefined ? d.badge : existing.badge,
        d.gsm !== undefined ? d.gsm : existing.gsm,
        d.fit ?? null,
        d.modelNote ?? null,
        d.fabricDetails ? JSON.stringify(d.fabricDetails) : null,
        d.washCare ? JSON.stringify(d.washCare) : null,
        d.tags ? JSON.stringify(d.tags) : null,
        d.sizeGuideType ?? null,
        d.seoTitle ?? null,
        d.seoDescription ?? null,
        now,
        id
      );

      if (d.images) {
        db.prepare(`DELETE FROM product_images WHERE product_id = ?`).run(id);
        const insImg = db.prepare(
          `INSERT INTO product_images (id, product_id, url, is_primary, sort_order)
           VALUES (?, ?, ?, ?, ?)`
        );
        d.images.forEach((img, idx) => {
          insImg.run(
            generateId("img"),
            id,
            img.url,
            img.isPrimary || idx === 0 ? 1 : 0,
            idx
          );
        });
      }

      if (d.variants) {
        const oldVariants = db
          .prepare(`SELECT id, sku, stock_qty FROM product_variants WHERE product_id = ?`)
          .all(id) as Array<{ id: string; sku: string; stock_qty: number }>;
        const oldMap = new Map(oldVariants.map((v) => [v.id, v]));

        db.prepare(`DELETE FROM product_variants WHERE product_id = ?`).run(id);

        const insVar = db.prepare(
          `INSERT INTO product_variants (
            id, product_id, size, color_name, color_hex, sku, barcode,
            price_override, stock_qty, low_stock_threshold, image_url, available
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        const insTx = db.prepare(
          `INSERT INTO inventory_transactions (
            id, product_id, variant_id, sku, delta, previous_qty, new_qty,
            reason, reference_type, reference_id, actor_id, actor_name, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'product_edit', ?, ?, ?, ?)`
        );

        for (const v of d.variants) {
          const varId = v.id || generateId("var");
          const prevStock = oldMap.get(varId)?.stock_qty ?? 0;
          const skuUpper = v.sku.trim().toUpperCase();

          insVar.run(
            varId,
            id,
            v.size,
            v.colorName,
            v.colorHex,
            skuUpper,
            v.barcode,
            v.priceOverride ?? null,
            v.stockQty,
            v.lowStockThreshold,
            v.imageUrl,
            v.available ? 1 : 0
          );

          if (v.stockQty !== prevStock) {
            insTx.run(
              generateId("tx"),
              id,
              varId,
              skuUpper,
              v.stockQty - prevStock,
              prevStock,
              v.stockQty,
              "Updated via product editor",
              id,
              auth.session.id,
              auth.session.name,
              now
            );
          }
        }
      }
    });

    updateTx();

    recordAuditLog({
      actor: auth.session,
      action:
        d.price !== undefined && d.price !== existing.price
          ? "product.price_updated"
          : "product.updated",
      resourceType: "product",
      resourceId: id,
      previousValue: {
        name: existing.name,
        price: existing.price,
        status: existing.status,
      },
      newValue: {
        name: d.name ?? existing.name,
        price: d.price ?? existing.price,
        status: d.status ?? existing.status,
      },
    });

    revalidateStorefront();
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update product";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  // Duplicate product endpoint
  const auth = await requireAdminApi("products", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const source = db.prepare(`SELECT * FROM products WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!source) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const newId = generateId("prod");
  const suffix = Math.random().toString(36).slice(2, 6);
  const newSlug = `${source.slug}-copy-${suffix}`;

  const dupTx = db.transaction(() => {
    db.prepare(
      `INSERT INTO products (
        id, slug, name, subtitle, short_description, description, brand,
        category_slug, collection_slug, price, compare_at_price, cost_price, currency,
        status, featured, is_new_arrival, is_bestseller, badge, gsm, fit, model_note,
        fabric_details_json, wash_care_json, tags_json, size_guide_type,
        seo_title, seo_description, popularity_score, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId,
      newSlug,
      `${source.name} (Copy)`,
      source.subtitle,
      source.short_description,
      source.description,
      source.brand,
      source.category_slug,
      source.collection_slug,
      source.price,
      source.compare_at_price,
      source.cost_price,
      source.currency,
      source.featured,
      source.is_new_arrival,
      source.is_bestseller,
      source.badge,
      source.gsm,
      source.fit,
      source.model_note,
      source.fabric_details_json,
      source.wash_care_json,
      source.tags_json,
      source.size_guide_type,
      `${source.name} (Copy) | DONKU`,
      source.seo_description,
      source.popularity_score,
      now,
      now
    );

    const imgs = db
      .prepare(`SELECT url, is_primary, sort_order FROM product_images WHERE product_id = ?`)
      .all(id) as Array<{ url: string; is_primary: number; sort_order: number }>;
    for (const img of imgs) {
      db.prepare(
        `INSERT INTO product_images (id, product_id, url, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)`
      ).run(generateId("img"), newId, img.url, img.is_primary, img.sort_order);
    }

    const vars = db
      .prepare(`SELECT * FROM product_variants WHERE product_id = ?`)
      .all(id) as Array<Record<string, unknown>>;
    for (const v of vars) {
      db.prepare(
        `INSERT INTO product_variants (
          id, product_id, size, color_name, color_hex, sku, barcode,
          price_override, stock_qty, low_stock_threshold, image_url, available
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        generateId("var"),
        newId,
        v.size,
        v.color_name,
        v.color_hex,
        `${v.sku}-${suffix.toUpperCase()}`,
        v.barcode,
        v.price_override,
        v.stock_qty,
        v.low_stock_threshold,
        v.image_url,
        v.available
      );
    }
  });

  dupTx();

  recordAuditLog({
    actor: auth.session,
    action: "product.duplicated",
    resourceType: "product",
    resourceId: newId,
    newValue: { sourceId: id, newSlug },
  });

  return NextResponse.json({ id: newId, slug: newSlug }, { status: 201 });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("products", "delete");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const existing = db
    .prepare(`SELECT id, name, slug FROM products WHERE id = ?`)
    .get(id) as { id: string; name: string; slug: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  db.prepare(`DELETE FROM products WHERE id = ?`).run(id);

  recordAuditLog({
    actor: auth.session,
    action: "product.deleted",
    resourceType: "product",
    resourceId: id,
    previousValue: existing,
  });

  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
