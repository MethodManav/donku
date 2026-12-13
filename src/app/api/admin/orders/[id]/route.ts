import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const updateOrderSchema = z.object({
  fulfillmentStatus: z
    .enum([
      "pending",
      "confirmed",
      "processing",
      "packed",
      "shipped",
      "delivered",
      "cancelled",
      "returned",
    ])
    .optional(),
  paymentStatus: z
    .enum(["pending", "paid", "failed", "refunded", "partially_refunded"])
    .optional(),
  paymentRef: z.string().optional(),
  courier: z.string().optional(),
  trackingNumber: z.string().optional(),
  internalNotes: z.string().optional(),
  refundAction: z.boolean().optional(),
  restockOnCancel: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("orders", "read");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const order = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const items = db
    .prepare(`SELECT * FROM order_items WHERE order_id = ?`)
    .all(id);
  const timeline = db
    .prepare(
      `SELECT * FROM order_timeline WHERE order_id = ? ORDER BY created_at DESC`
    )
    .all(id);

  return NextResponse.json({ order, items, timeline });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("orders", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const existing = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as
    | {
        id: string;
        order_number: string;
        fulfillment_status: string;
        payment_status: string;
        payment_method: string;
        payment_ref: string;
        courier: string;
        tracking_number: string;
        internal_notes: string;
        total: number;
      }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order update" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.refundAction || d.paymentStatus === "refunded" || d.paymentStatus === "partially_refunded") {
      if (!hasPermission(auth.session.permissions, "orders", "refund")) {
        return NextResponse.json(
          { error: "Forbidden: requires orders:refund permission" },
          { status: 403 }
        );
      }
      if (existing.payment_status !== "paid") {
        return NextResponse.json(
          {
            error:
              "Cannot process refund because payment has not been verified as paid.",
          },
          { status: 400 }
        );
      }
    }

    if (d.paymentStatus === "paid" && existing.payment_status !== "paid") {
      if (existing.payment_method !== "cod" && !d.paymentRef?.trim()) {
        return NextResponse.json(
          {
            error:
              "Prepaid orders require a verified payment reference ID before marking as paid.",
          },
          { status: 400 }
        );
      }
    }

    const now = new Date().toISOString();

    db.transaction(() => {
      const nextFulfillment = d.fulfillmentStatus ?? existing.fulfillment_status;
      const nextPayment = d.refundAction
        ? "refunded"
        : d.paymentStatus ?? existing.payment_status;

      db.prepare(
        `UPDATE orders SET
          fulfillment_status = ?,
          payment_status = ?,
          payment_ref = COALESCE(?, payment_ref),
          courier = COALESCE(?, courier),
          tracking_number = COALESCE(?, tracking_number),
          internal_notes = COALESCE(?, internal_notes),
          updated_at = ?
        WHERE id = ?`
      ).run(
        nextFulfillment,
        nextPayment,
        d.paymentRef ?? null,
        d.courier ?? null,
        d.trackingNumber ?? null,
        d.internalNotes ?? null,
        now,
        id
      );

      // Atomic restock ONLY when explicitly cancelling an unshipped order
      if (
        d.fulfillmentStatus === "cancelled" &&
        existing.fulfillment_status !== "cancelled" &&
        d.restockOnCancel !== false
      ) {
        const items = db
          .prepare(
            `SELECT product_id, variant_id, sku, quantity FROM order_items WHERE order_id = ?`
          )
          .all(id) as Array<{
          product_id: string;
          variant_id: string | null;
          sku: string;
          quantity: number;
        }>;

        for (const item of items) {
          if (!item.variant_id) continue;
          const variant = db
            .prepare(`SELECT stock_qty FROM product_variants WHERE id = ?`)
            .get(item.variant_id) as { stock_qty: number } | undefined;
          if (!variant) continue;

          const prevQty = variant.stock_qty;
          const nextQty = prevQty + item.quantity;
          db.prepare(`UPDATE product_variants SET stock_qty = ? WHERE id = ?`).run(
            nextQty,
            item.variant_id
          );
          db.prepare(
            `INSERT INTO inventory_transactions (
              id, product_id, variant_id, sku, delta, previous_qty, new_qty,
              reason, reference_type, reference_id, actor_id, actor_name, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'order_cancel', ?, ?, ?, ?)`
          ).run(
            generateId("tx"),
            item.product_id,
            item.variant_id,
            item.sku,
            item.quantity,
            prevQty,
            nextQty,
            `Order ${existing.order_number} cancelled — stock restored`,
            existing.order_number,
            auth.session.id,
            auth.session.name,
            now
          );
        }
      }

      const timelineMessages: string[] = [];
      if (d.fulfillmentStatus && d.fulfillmentStatus !== existing.fulfillment_status) {
        timelineMessages.push(`Fulfillment updated to ${d.fulfillmentStatus}`);
      }
      if (d.refundAction || (d.paymentStatus && d.paymentStatus !== existing.payment_status)) {
        timelineMessages.push(`Payment status updated to ${nextPayment}`);
      }
      if (d.trackingNumber && d.trackingNumber !== existing.tracking_number) {
        timelineMessages.push(
          `Tracking assigned (${d.courier || existing.courier || "Courier"}: ${d.trackingNumber})`
        );
      }

      if (timelineMessages.length > 0) {
        db.prepare(
          `INSERT INTO order_timeline (id, order_id, status, message, actor_name, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(
          generateId("tl"),
          id,
          nextFulfillment,
          timelineMessages.join(" · "),
          auth.session.name,
          now
        );
      }
    }).immediate();

    recordAuditLog({
      actor: auth.session,
      action: d.refundAction ? "order.refunded" : "order.updated",
      resourceType: "order",
      resourceId: existing.order_number,
      previousValue: {
        fulfillmentStatus: existing.fulfillment_status,
        paymentStatus: existing.payment_status,
        trackingNumber: existing.tracking_number,
      },
      newValue: d,
    });

    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order" },
      { status: 400 }
    );
  }
}
