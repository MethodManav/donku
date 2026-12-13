import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import {
  fetchOrdersAndItemsInRange,
  resolveDateWindow,
  type DateRangeKey,
} from "@/lib/services/metrics";

export async function GET(request: Request) {
  const auth = await requireAdminApi("overview", "read");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const range = (searchParams.get("range") || "30d") as DateRangeKey;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const window = resolveDateWindow(range, from, to);
  const { orders, items } = fetchOrdersAndItemsInRange(
    window.startIso,
    window.endIso
  );
  const { orders: prevOrders } = fetchOrdersAndItemsInRange(
    window.prevStartIso,
    window.prevEndIso
  );

  const validOrders = orders.filter((o) => o.fulfillment_status !== "cancelled");
  const validPrevOrders = prevOrders.filter(
    (o) => o.fulfillment_status !== "cancelled"
  );

  const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
  const prevRevenue = validPrevOrders.reduce((s, o) => s + o.total, 0);
  const totalOrders = validOrders.length;
  const prevOrderCount = validPrevOrders.length;
  const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
  const prevAov =
    prevOrderCount > 0 ? Math.round(prevRevenue / prevOrderCount) : 0;

  const db = getDb();
  const totalCustomers = (
    db.prepare(`SELECT COUNT(*) as cnt FROM customers`).get() as { cnt: number }
  ).cnt;

  // Compute Gross Profit strictly from order_items belonging to non-cancelled orders that have unit_cost
  const validOrderSet = new Set(validOrders.map((o) => o.id));
  const validItems = items.filter((i) => validOrderSet.has(i.order_id));
  const itemsWithCost = validItems.filter((i) => i.unit_cost !== null);
  const grossProfit =
    itemsWithCost.length > 0
      ? itemsWithCost.reduce(
          (s, i) => s + (i.unit_price - (i.unit_cost ?? 0)) * i.quantity,
          0
        )
      : null;

  // Time series by day
  const byDateMap = new Map<
    string,
    { date: string; revenue: number; orders: number; prevRevenue: number }
  >();
  for (const o of validOrders) {
    const day = o.created_at.slice(0, 10);
    const curr = byDateMap.get(day) ?? {
      date: day,
      revenue: 0,
      orders: 0,
      prevRevenue: 0,
    };
    curr.revenue += o.total;
    curr.orders += 1;
    byDateMap.set(day, curr);
  }
  const timeSeries = Array.from(byDateMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Sales by product
  const byProductMap = new Map<
    string,
    { name: string; revenue: number; units: number }
  >();
  for (const item of validItems) {
    const curr = byProductMap.get(item.product_id) ?? {
      name: item.product_name,
      revenue: 0,
      units: 0,
    };
    curr.revenue += item.total_price;
    curr.units += item.quantity;
    byProductMap.set(item.product_id, curr);
  }
  const topProducts = Array.from(byProductMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  // Sales by collection
  const collectionNames = new Map(
    (
      db.prepare(`SELECT slug, name FROM collections`).all() as Array<{
        slug: string;
        name: string;
      }>
    ).map((c) => [c.slug, c.name])
  );
  const byCollectionMap = new Map<
    string,
    { name: string; revenue: number; units: number }
  >();
  for (const item of validItems) {
    const slug = item.collection_slug || "unassigned";
    const curr = byCollectionMap.get(slug) ?? {
      name: collectionNames.get(slug) || slug,
      revenue: 0,
      units: 0,
    };
    curr.revenue += item.total_price;
    curr.units += item.quantity;
    byCollectionMap.set(slug, curr);
  }
  const salesByCollection = Array.from(byCollectionMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );

  // Sales by country
  const byCountryMap = new Map<
    string,
    { country: string; revenue: number; orders: number }
  >();
  for (const o of validOrders) {
    const c = o.country || "India";
    const curr = byCountryMap.get(c) ?? { country: c, revenue: 0, orders: 0 };
    curr.revenue += o.total;
    curr.orders += 1;
    byCountryMap.set(c, curr);
  }
  const salesByCountry = Array.from(byCountryMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );

  // New vs Returning customers within window
  const allOrderCountsByCust = new Map(
    (
      db
        .prepare(
          `SELECT customer_id, COUNT(*) as cnt FROM orders WHERE fulfillment_status != 'cancelled' AND customer_id IS NOT NULL GROUP BY customer_id`
        )
        .all() as Array<{ customer_id: string; cnt: number }>
    ).map((r) => [r.customer_id, r.cnt])
  );
  let newCustomerOrders = 0;
  let returningCustomerOrders = 0;
  for (const o of validOrders) {
    const cnt = o.customer_id ? allOrderCountsByCust.get(o.customer_id) ?? 1 : 1;
    if (cnt > 1) returningCustomerOrders += 1;
    else newCustomerOrders += 1;
  }

  // Order status distribution (including cancelled for full visibility)
  const statusMap = new Map<string, number>();
  for (const o of orders) {
    statusMap.set(
      o.fulfillment_status,
      (statusMap.get(o.fulfillment_status) ?? 0) + 1
    );
  }
  const statusDistribution = Array.from(statusMap.entries()).map(
    ([status, count]) => ({ status, count })
  );

  // Low stock alerts
  const lowStockAlerts = db
    .prepare(
      `SELECT v.id, v.sku, v.size, v.color_name, v.stock_qty, v.low_stock_threshold, p.name as product_name, p.id as product_id
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE v.stock_qty <= v.low_stock_threshold AND p.status = 'active'
       ORDER BY v.stock_qty ASC
       LIMIT 10`
    )
    .all();

  const recentOrders = db
    .prepare(
      `SELECT id, order_number, customer_name, total, payment_status, fulfillment_status, created_at
       FROM orders ORDER BY created_at DESC LIMIT 6`
    )
    .all();

  const recentActivity = db
    .prepare(
      `SELECT id, actor_name, actor_role, action, resource_type, resource_id, created_at
       FROM audit_logs ORDER BY created_at DESC LIMIT 8`
    )
    .all();

  const pendingReturnsCount = (
    db
      .prepare(
        `SELECT COUNT(*) as cnt FROM returns WHERE status IN ('requested','under_review','received','quality_check')`
      )
      .get() as { cnt: number }
  ).cnt;

  const pendingOrdersCount = (
    db
      .prepare(
        `SELECT COUNT(*) as cnt FROM orders WHERE fulfillment_status IN ('pending','confirmed','processing','packed')`
      )
      .get() as { cnt: number }
  ).cnt;

  return NextResponse.json({
    kpis: {
      totalRevenue,
      prevRevenue,
      totalOrders,
      prevOrders: prevOrderCount,
      aov,
      prevAov,
      totalCustomers,
      grossProfit,
      conversionRate: null,
      conversionNote: "Connect storefront analytics session tracking to measure conversion rate",
    },
    charts: {
      timeSeries,
      topProducts,
      salesByCollection,
      salesByCountry,
      customerSplit: [
        { name: "New Customers", value: newCustomerOrders },
        { name: "Returning Customers", value: returningCustomerOrders },
      ],
      statusDistribution,
    },
    widgets: {
      recentOrders,
      lowStockAlerts,
      recentActivity,
      pendingActions: {
        pendingOrdersCount,
        pendingReturnsCount,
        lowStockCount: lowStockAlerts.length,
      },
    },
    window,
  });
}
