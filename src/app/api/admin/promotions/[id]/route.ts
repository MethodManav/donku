import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";

const patchPromoSchema = z.object({
  name: z.string().min(2).optional(),
  discountType: z.enum(["percentage", "fixed"]).optional(),
  discountValue: z.number().int().positive().optional(),
  minOrderValue: z.number().int().min(0).optional(),
  scope: z.enum(["all", "product", "collection"]).optional(),
  targetId: z.string().optional(),
  firstOrderOnly: z.boolean().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  startsAt: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  active: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("marketing", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();
  const existing = db.prepare(`SELECT * FROM promotions WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Promotion not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = patchPromoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid promotion update" }, { status: 400 });
    }
    const d = parsed.data;

    db.prepare(
      `UPDATE promotions SET
        name = COALESCE(?, name),
        discount_type = COALESCE(?, discount_type),
        discount_value = COALESCE(?, discount_value),
        min_order_value = COALESCE(?, min_order_value),
        scope = COALESCE(?, scope),
        target_id = COALESCE(?, target_id),
        first_order_only = COALESCE(?, first_order_only),
        usage_limit = ?,
        starts_at = ?,
        expires_at = ?,
        active = COALESCE(?, active)
       WHERE id = ?`
    ).run(
      d.name ?? null,
      d.discountType ?? null,
      d.discountValue ?? null,
      d.minOrderValue ?? null,
      d.scope ?? null,
      d.targetId ?? null,
      d.firstOrderOnly !== undefined ? (d.firstOrderOnly ? 1 : 0) : null,
      d.usageLimit !== undefined ? d.usageLimit : existing.usage_limit,
      d.startsAt !== undefined ? d.startsAt : existing.starts_at,
      d.expiresAt !== undefined ? d.expiresAt : existing.expires_at,
      d.active !== undefined ? (d.active ? 1 : 0) : null,
      id
    );

    recordAuditLog({
      actor: auth.session,
      action: "promotion.updated",
      resourceType: "promotion",
      resourceId: String(existing.code),
      newValue: d,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update promotion" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("marketing", "delete");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();
  const existing = db
    .prepare(`SELECT id, code FROM promotions WHERE id = ?`)
    .get(id) as { id: string; code: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Promotion not found" }, { status: 404 });
  }

  db.prepare(`DELETE FROM promotions WHERE id = ?`).run(id);

  recordAuditLog({
    actor: auth.session,
    action: "promotion.deleted",
    resourceType: "promotion",
    resourceId: existing.code,
    previousValue: existing,
  });

  return NextResponse.json({ ok: true });
}
