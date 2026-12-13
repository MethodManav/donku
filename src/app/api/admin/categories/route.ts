import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  parentId: z.string().nullable().optional(),
  tagline: z.string().optional().default(""),
  image: z.string().optional().default("/images/prod-tee-bone.jpg"),
  displayOrder: z.number().int().default(0),
  published: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireAdminApi("collections", "read");
  if (auth.error) return auth.error;

  const db = getDb();
  const categories = db
    .prepare(
      `SELECT c.*, (
        SELECT COUNT(*) FROM products p WHERE p.category_slug = c.slug
      ) as product_count
      FROM categories c
      ORDER BY c.display_order ASC, c.name ASC`
    )
    .all();

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("collections", "write");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const id = generateId("cat");
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO categories (id, slug, name, parent_id, tagline, image, display_order, published, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      d.slug,
      d.name,
      d.parentId ?? null,
      d.tagline,
      d.image,
      d.displayOrder,
      d.published ? 1 : 0,
      now
    );

    recordAuditLog({
      actor: auth.session,
      action: "category.created",
      resourceType: "category",
      resourceId: id,
      newValue: { name: d.name, slug: d.slug },
    });

    revalidateStorefront();
    return NextResponse.json({ id, slug: d.slug }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create category";
    return NextResponse.json(
      { error: msg.includes("UNIQUE") ? "Category slug already exists" : msg },
      { status: msg.includes("UNIQUE") ? 409 : 400 }
    );
  }
}
