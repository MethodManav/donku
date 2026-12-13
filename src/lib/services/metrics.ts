import { getDb } from "@/lib/db/client";

export type DateRangeKey =
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "90d"
  | "year"
  | "custom";

export function resolveDateWindow(
  range: DateRangeKey,
  customFrom?: string | null,
  customTo?: string | null
): {
  startIso: string;
  endIso: string;
  prevStartIso: string;
  prevEndIso: string;
} {
  const now = new Date();
  let start = new Date(now);
  let end = new Date(now);

  if (range === "today") {
    start.setUTCHours(0, 0, 0, 0);
  } else if (range === "yesterday") {
    start.setUTCDate(start.getUTCDate() - 1);
    start.setUTCHours(0, 0, 0, 0);
    end = new Date(start);
    end.setUTCHours(23, 59, 59, 999);
  } else if (range === "7d") {
    start.setUTCDate(start.getUTCDate() - 6);
    start.setUTCHours(0, 0, 0, 0);
  } else if (range === "30d") {
    start.setUTCDate(start.getUTCDate() - 29);
    start.setUTCHours(0, 0, 0, 0);
  } else if (range === "90d") {
    start.setUTCDate(start.getUTCDate() - 89);
    start.setUTCHours(0, 0, 0, 0);
  } else if (range === "year") {
    start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
  } else if (range === "custom" && customFrom && customTo) {
    start = new Date(`${customFrom}T00:00:00.000Z`);
    end = new Date(`${customTo}T23:59:59.999Z`);
  } else {
    start.setUTCDate(start.getUTCDate() - 29);
    start.setUTCHours(0, 0, 0, 0);
  }

  const spanMs = Math.max(24 * 60 * 60 * 1000, end.getTime() - start.getTime());
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - spanMs);

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    prevStartIso: prevStart.toISOString(),
    prevEndIso: prevEnd.toISOString(),
  };
}

export interface OrderRecordRow {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  subtotal: number;
  discount_code: string | null;
  discount_amount: number;
  shipping_fee: number;
  tax_amount: number;
  total: number;
  payment_method: string;
  payment_status: string;
  fulfillment_status: string;
  country: string;
  region: string;
  created_at: string;
}

export interface OrderItemRow {
  order_id: string;
  product_id: string;
  sku: string;
  product_name: string;
  collection_slug: string;
  size: string;
  color_name: string;
  quantity: number;
  unit_price: number;
  unit_cost: number | null;
  total_price: number;
}

export function fetchOrdersAndItemsInRange(startIso: string, endIso: string) {
  const db = getDb();
  const orders = db
    .prepare(
      `SELECT * FROM orders
       WHERE created_at >= ? AND created_at <= ?
       ORDER BY created_at DESC`
    )
    .all(startIso, endIso) as OrderRecordRow[];

  const orderIds = orders.map((o) => o.id);
  let items: OrderItemRow[] = [];
  if (orderIds.length > 0) {
    const placeholders = orderIds.map(() => "?").join(",");
    items = db
      .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders})`)
      .all(...orderIds) as OrderItemRow[];
  }

  return { orders, items };
}
