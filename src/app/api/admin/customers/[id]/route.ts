import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";

const patchCustomerSchema = z.object({
  segment: z.enum(["new", "regular", "repeat", "vip", "at_risk"]).optional(),
  notes: z.string().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("customers", "read");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const customer = db
    .prepare(`SELECT * FROM customers WHERE id = ?`)
    .get(id) as Record<string, unknown> | undefined;

  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const orders = db
    .prepare(
      `SELECT id, order_number, total, payment_status, fulfillment_status, created_at
       FROM orders WHERE customer_id = ? ORDER BY created_at DESC`
    )
    .all(id);

  const returns = db
    .prepare(
      `SELECT id, return_number, order_number, request_type, status, refund_amount, created_at
       FROM returns WHERE customer_id = ? ORDER BY created_at DESC`
    )
    .all(id);

  return NextResponse.json({ customer, orders, returns });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("customers", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  try {
    const body = await request.json();
    const parsed = patchCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }

    db.prepare(
      `UPDATE customers SET
        segment = COALESCE(?, segment),
        notes = COALESCE(?, notes)
       WHERE id = ?`
    ).run(parsed.data.segment ?? null, parsed.data.notes ?? null, id);

    recordAuditLog({
      actor: auth.session,
      action: "customer.updated",
      resourceType: "customer",
      resourceId: id,
      newValue: parsed.data,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update customer" }, { status: 400 });
  }
}
