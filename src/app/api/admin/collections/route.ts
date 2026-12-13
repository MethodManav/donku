import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const collectionSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  season: z.string().optional().default(""),
  tagline: z.string().optional().default(""),
  description: z.string().optional().default(""),
  image: z.string().optional().default("/images/col-concrete-echoes.jpg"),
  heroImage: z.string().optional().default("/images/hero-1.jpg"),
  displayOrder: z.number().int().default(0),
  published: z.boolean().default(true),
  seoTitle: z.string().optional().default(""),
  seoDescription: z.string().optional().default(""),
  productIds: z.array(z.string()).optional(),
});

export async function GET() {
  const auth = await requireAdminApi("collections", "read");
  if (auth.error) return auth.error;

  const db = getDb();
  const collections = db
    .prepare(
      `SELECT col.*, (
        SELECT COUNT(*) FROM products p WHERE p.collection_slug = col.slug
      ) as product_count
      FROM collections col
      ORDER BY col.display_order ASC, col.name ASC`
    )
    .all();

  return NextResponse.json({ collections });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("collections", "write");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = collectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid collection" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const id = generateId("col");
    const now = new Date().toISOString();

    db.transaction(() => {
      db.prepare(
        `INSERT INTO collections (
          id, slug, name, season, tagline, description, image, hero_image,
          display_order, published, seo_title, seo_description, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        d.slug,
        d.name,
        d.season,
        d.tagline,
        d.description,
        d.image,
        d.heroImage,
        d.displayOrder,
        d.published ? 1 : 0,
        d.seoTitle || `${d.name} | DONKU`,
        d.seoDescription || d.description,
        now
      );

      if (d.productIds && d.productIds.length > 0) {
        const placeholders = d.productIds.map(() => "?").join(",");
        db.prepare(
          `UPDATE products SET collection_slug = ?, updated_at = ? WHERE id IN (${placeholders})`
        ).run(d.slug, now, ...d.productIds);
      }
    })();

    recordAuditLog({
      actor: auth.session,
      action: "collection.created",
      resourceType: "collection",
      resourceId: id,
      newValue: { name: d.name, slug: d.slug, published: d.published },
    });

    revalidateStorefront();
    return NextResponse.json({ id, slug: d.slug }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create collection";
    return NextResponse.json(
      { error: msg.includes("UNIQUE") ? "Collection slug already exists" : msg },
      { status: msg.includes("UNIQUE") ? 409 : 400 }
    );
  }
}
