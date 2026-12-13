import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const updateReturnSchema = z.object({
  status: z
    .enum([
      "requested",
      "under_review",
      "approved",
      "rejected",
      "received",
      "quality_check",
      "refunded",
      "exchanged",
      "closed",
    ])
    .optional(),
  conditionNote: z.string().optional(),
  inspectionPassed: z.boolean().optional(),
  restockApproved: z.boolean().optional(),
  refundAmount: z.number().int().min(0).optional(),
  adminNotes: z.string().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("returns", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const existing = db.prepare(`SELECT * FROM returns WHERE id = ?`).get(id) as
    | {
        id: string;
        return_number: string;
        order_id: string;
        order_number: string;
        status: string;
        inspection_passed: number;
        restocked: number;
        refund_amount: number;
        items_json: string;
      }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Return not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateReturnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid return update" }, { status: 400 });
    }

    const d = parsed.data;
    if (d.status === "refunded" && !hasPermission(auth.session.permissions, "returns", "refund")) {
      return NextResponse.json(
        { error: "Forbidden: requires returns:refund permission" },
        { status: 403 }
      );
    }

    const inspectionPassed =
      d.inspectionPassed !== undefined
        ? d.inspectionPassed
        : existing.inspection_passed === 1;

    // Never allow restocking uninspected or damaged goods
    if (d.restockApproved && !inspectionPassed) {
      return NextResponse.json(
        {
          error:
            "Returned items cannot be restored to sellable inventory until quality inspection passes.",
        },
        { status: 400 }
      );
    }

    if (d.restockApproved && existing.restocked === 1) {
      return NextResponse.json(
        { error: "Inventory for this return was already restocked." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    db.transaction(() => {
      const nextStatus = d.status ?? existing.status;
      const shouldRestock = Boolean(
        d.restockApproved && inspectionPassed && existing.restocked === 0
      );

      db.prepare(
        `UPDATE returns SET
          status = ?,
          condition_note = COALESCE(?, condition_note),
          inspection_passed = ?,
          restocked = ?,
          refund_amount = COALESCE(?, refund_amount),
          admin_notes = COALESCE(?, admin_notes),
          updated_at = ?
        WHERE id = ?`
      ).run(
        nextStatus,
        d.conditionNote ?? null,
        inspectionPassed ? 1 : 0,
        shouldRestock ? 1 : existing.restocked,
        d.refundAmount ?? null,
        d.adminNotes ?? null,
        now,
        id
      );

      if (shouldRestock) {
        const items = JSON.parse(existing.items_json || "[]") as Array<{
          productId: string;
          variantId?: string;
          sku?: string;
          size: string;
          colorName: string;
          quantity: number;
        }>;

        for (const item of items) {
          const variant = item.variantId
            ? (db
                .prepare(
                  `SELECT id, product_id, sku, stock_qty FROM product_variants WHERE id = ?`
                )
                .get(item.variantId) as
                | { id: string; product_id: string; sku: string; stock_qty: number }
                | undefined)
            : (db
                .prepare(
                  `SELECT id, product_id, sku, stock_qty FROM product_variants WHERE product_id = ? AND size = ? AND LOWER(color_name) = LOWER(?)`
                )
                .get(item.productId, item.size, item.colorName) as
                | { id: string; product_id: string; sku: string; stock_qty: number }
                | undefined);

          if (!variant) continue;

          const prevQty = variant.stock_qty;
          const nextQty = prevQty + item.quantity;
          db.prepare(`UPDATE product_variants SET stock_qty = ? WHERE id = ?`).run(
            nextQty,
            variant.id
          );

          db.prepare(
            `INSERT INTO inventory_transactions (
              id, product_id, variant_id, sku, delta, previous_qty, new_qty,
              reason, reference_type, reference_id, actor_id, actor_name, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'return_restock', ?, ?, ?, ?)`
          ).run(
            generateId("tx"),
            variant.product_id,
            variant.id,
            variant.sku,
            item.quantity,
            prevQty,
            nextQty,
            `Return ${existing.return_number} passed quality inspection`,
            existing.return_number,
            auth.session.id,
            auth.session.name,
            now
          );
        }
      }

      if (nextStatus === "refunded") {
        db.prepare(
          `UPDATE orders SET payment_status = 'refunded', fulfillment_status = 'returned', updated_at = ? WHERE id = ?`
        ).run(now, existing.order_id);
        db.prepare(
          `INSERT INTO order_timeline (id, order_id, status, message, actor_name, created_at)
           VALUES (?, ?, 'returned', ?, ?, ?)`
        ).run(
          generateId("tl"),
          existing.order_id,
          `Return ${existing.return_number} refunded`,
          auth.session.name,
          now
        );
      }
    }).immediate();

    recordAuditLog({
      actor: auth.session,
      action: d.restockApproved ? "return.restocked" : "return.updated",
      resourceType: "return",
      resourceId: existing.return_number,
      previousValue: { status: existing.status, restocked: existing.restocked },
      newValue: d,
    });

    if (d.restockApproved || d.status === "refunded") {
      revalidateStorefront();
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update return" },
      { status: 400 }
    );
  }
}
