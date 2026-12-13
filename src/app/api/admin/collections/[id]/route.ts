import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const updateCollectionSchema = z.object({
  name: z.string().min(2).optional(),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/).optional(),
  season: z.string().optional(),
  tagline: z.string().optional(),
  description: z.string().optional(),
  image: z.string().optional(),
  heroImage: z.string().optional(),
  displayOrder: z.number().int().optional(),
  published: z.boolean().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  productIds: z.array(z.string()).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("collections", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();
  const existing = db
    .prepare(`SELECT * FROM collections WHERE id = ?`)
    .get(id) as Record<string, unknown> | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Collection not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateCollectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    const nextSlug = d.slug ?? (existing.slug as string);

    db.transaction(() => {
      db.prepare(
        `UPDATE collections SET
          name = COALESCE(?, name),
          slug = COALESCE(?, slug),
          season = COALESCE(?, season),
          tagline = COALESCE(?, tagline),
          description = COALESCE(?, description),
          image = COALESCE(?, image),
          hero_image = COALESCE(?, hero_image),
          display_order = COALESCE(?, display_order),
          published = COALESCE(?, published),
          seo_title = COALESCE(?, seo_title),
          seo_description = COALESCE(?, seo_description)
        WHERE id = ?`
      ).run(
        d.name ?? null,
        d.slug ?? null,
        d.season ?? null,
        d.tagline ?? null,
        d.description ?? null,
        d.image ?? null,
        d.heroImage ?? null,
        d.displayOrder ?? null,
        d.published !== undefined ? (d.published ? 1 : 0) : null,
        d.seoTitle ?? null,
        d.seoDescription ?? null,
        id
      );

      if (d.slug && d.slug !== existing.slug) {
        db.prepare(
          `UPDATE products SET collection_slug = ?, updated_at = ? WHERE collection_slug = ?`
        ).run(d.slug, now, existing.slug);
      }

      if (d.productIds !== undefined) {
        db.prepare(
          `UPDATE products SET collection_slug = '', updated_at = ? WHERE collection_slug = ?`
        ).run(now, nextSlug);
        if (d.productIds.length > 0) {
          const placeholders = d.productIds.map(() => "?").join(",");
          db.prepare(
            `UPDATE products SET collection_slug = ?, updated_at = ? WHERE id IN (${placeholders})`
          ).run(nextSlug, now, ...d.productIds);
        }
      }
    })();

    recordAuditLog({
      actor: auth.session,
      action: "collection.updated",
      resourceType: "collection",
      resourceId: id,
      previousValue: { name: existing.name, published: existing.published },
      newValue: { name: d.name ?? existing.name, published: d.published },
    });

    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("collections", "delete");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();
  const existing = db
    .prepare(`SELECT id, name, slug FROM collections WHERE id = ?`)
    .get(id) as { id: string; name: string; slug: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Collection not found" }, { status: 404 });
  }

  db.transaction(() => {
    db.prepare(`UPDATE products SET collection_slug = '' WHERE collection_slug = ?`).run(
      existing.slug
    );
    db.prepare(`DELETE FROM collections WHERE id = ?`).run(id);
  })();

  recordAuditLog({
    actor: auth.session,
    action: "collection.deleted",
    resourceType: "collection",
    resourceId: id,
    previousValue: existing,
  });

  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
