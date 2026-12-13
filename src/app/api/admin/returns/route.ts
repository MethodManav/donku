import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";

const createReturnSchema = z.object({
  orderId: z.string().min(1),
  requestType: z.enum(["return", "exchange"]).default("return"),
  reason: z.string().min(3),
  conditionNote: z.string().optional().default(""),
  refundAmount: z.number().int().min(0).default(0),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi("returns", "read");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";

  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM returns ORDER BY created_at DESC`)
    .all() as Array<Record<string, unknown>>;

  const filtered = status ? rows.filter((r) => r.status === status) : rows;
  return NextResponse.json({ returns: filtered });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("returns", "write");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createReturnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid return payload" },
        { status: 400 }
      );
    }

    const db = getDb();
    const order = db
      .prepare(`SELECT * FROM orders WHERE id = ?`)
      .get(parsed.data.orderId) as
      | {
          id: string;
          order_number: string;
          customer_id: string | null;
          customer_name: string;
        }
      | undefined;

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const items = db
      .prepare(
        `SELECT product_id as productId, variant_id as variantId, sku, product_name as productName, size, color_name as colorName, quantity, unit_price as unitPrice
         FROM order_items WHERE order_id = ?`
      )
      .all(order.id);

    const id = generateId("ret");
    const returnNumber = `RET-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO returns (
        id, return_number, order_id, order_number, customer_id, customer_name,
        request_type, reason, condition_note, inspection_passed, restocked,
        status, refund_amount, items_json, admin_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'requested', ?, ?, '', ?, ?)`
    ).run(
      id,
      returnNumber,
      order.id,
      order.order_number,
      order.customer_id,
      order.customer_name,
      parsed.data.requestType,
      parsed.data.reason,
      parsed.data.conditionNote,
      parsed.data.refundAmount,
      JSON.stringify(items),
      now,
      now
    );

    recordAuditLog({
      actor: auth.session,
      action: "return.created",
      resourceType: "return",
      resourceId: returnNumber,
      newValue: { orderNumber: order.order_number, requestType: parsed.data.requestType },
    });

    return NextResponse.json({ id, returnNumber }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create return" },
      { status: 400 }
    );
  }
}
