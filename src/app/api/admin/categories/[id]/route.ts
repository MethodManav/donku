import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const updateCatSchema = z.object({
  name: z.string().min(2).optional(),
  tagline: z.string().optional(),
  image: z.string().optional(),
  parentId: z.string().nullable().optional(),
  displayOrder: z.number().int().optional(),
  published: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("collections", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();
  const existing = db.prepare(`SELECT * FROM categories WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateCatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const d = parsed.data;
    db.prepare(
      `UPDATE categories SET
        name = COALESCE(?, name),
        tagline = COALESCE(?, tagline),
        image = COALESCE(?, image),
        parent_id = ?,
        display_order = COALESCE(?, display_order),
        published = COALESCE(?, published)
       WHERE id = ?`
    ).run(
      d.name ?? null,
      d.tagline ?? null,
      d.image ?? null,
      d.parentId !== undefined ? d.parentId : existing.parent_id,
      d.displayOrder ?? null,
      d.published !== undefined ? (d.published ? 1 : 0) : null,
      id
    );

    recordAuditLog({
      actor: auth.session,
      action: "category.updated",
      resourceType: "category",
      resourceId: id,
      newValue: d,
    });

    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update category" },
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
    .prepare(`SELECT id, name, slug FROM categories WHERE id = ?`)
    .get(id) as { id: string; name: string; slug: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  db.prepare(`DELETE FROM categories WHERE id = ?`).run(id);
  recordAuditLog({
    actor: auth.session,
    action: "category.deleted",
    resourceType: "category",
    resourceId: id,
    previousValue: existing,
  });

  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
