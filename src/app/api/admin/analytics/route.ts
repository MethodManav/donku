import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import {
  fetchOrdersAndItemsInRange,
  resolveDateWindow,
  type DateRangeKey,
} from "@/lib/services/metrics";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "json";

  const auth = await requireAdminApi(
    "analytics",
    format === "csv" ? "export" : "read"
  );
  if (auth.error) return auth.error;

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

  const db = getDb();
  const validOrders = orders.filter((o) => o.fulfillment_status !== "cancelled");
  const validOrderSet = new Set(validOrders.map((o) => o.id));
  const validItems = items.filter((i) => validOrderSet.has(i.order_id));

  // 1. Sales Analytics
  const grossSales = validOrders.reduce((s, o) => s + o.subtotal, 0);
  const discounts = validOrders.reduce((s, o) => s + o.discount_amount, 0);
  const refunds = orders
    .filter((o) => o.payment_status === "refunded")
    .reduce((s, o) => s + o.total, 0);
  const netSales = validOrders.reduce((s, o) => s + o.total, 0) - refunds;
  const aov =
    validOrders.length > 0 ? Math.round(netSales / validOrders.length) : 0;
  const prevNetSales = prevOrders
    .filter((o) => o.fulfillment_status !== "cancelled")
    .reduce((s, o) => s + o.total, 0);

  const dailySalesMap = new Map<
    string,
    { date: string; gross: number; net: number; discounts: number; orders: number }
  >();
  for (const o of validOrders) {
    const d = o.created_at.slice(0, 10);
    const curr = dailySalesMap.get(d) ?? {
      date: d,
      gross: 0,
      net: 0,
      discounts: 0,
      orders: 0,
    };
    curr.gross += o.subtotal;
    curr.net += o.total;
    curr.discounts += o.discount_amount;
    curr.orders += 1;
    dailySalesMap.set(d, curr);
  }
  const salesByDate = Array.from(dailySalesMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // 2. Product Analytics (best sellers, slow movers, size & colour popularity)
  const allProducts = db
    .prepare(`SELECT id, name, category_slug, price, status FROM products`)
    .all() as Array<{
    id: string;
    name: string;
    category_slug: string;
    price: number;
    status: string;
  }>;

  const prodStats = new Map<
    string,
    { id: string; name: string; units: number; revenue: number }
  >();
  for (const p of allProducts) {
    prodStats.set(p.id, { id: p.id, name: p.name, units: 0, revenue: 0 });
  }
  const sizeCounts = new Map<string, number>();
  const colorCounts = new Map<string, number>();

  for (const item of validItems) {
    const entry = prodStats.get(item.product_id) ?? {
      id: item.product_id,
      name: item.product_name,
      units: 0,
      revenue: 0,
    };
    entry.units += item.quantity;
    entry.revenue += item.total_price;
    prodStats.set(item.product_id, entry);

    sizeCounts.set(item.size, (sizeCounts.get(item.size) ?? 0) + item.quantity);
    colorCounts.set(
      item.color_name,
      (colorCounts.get(item.color_name) ?? 0) + item.quantity
    );
  }

  const productList = Array.from(prodStats.values());
  const bestSellingProducts = [...productList]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);
  const slowMovingProducts = [...productList]
    .sort((a, b) => a.units - b.units)
    .slice(0, 6);
  const sizePopularity = Array.from(sizeCounts.entries())
    .map(([size, units]) => ({ size, units }))
    .sort((a, b) => b.units - a.units);
  const colorPopularity = Array.from(colorCounts.entries())
    .map(([color, units]) => ({ color, units }))
    .sort((a, b) => b.units - a.units);

  // 3. Customer Analytics
  const customerSummary = db
    .prepare(
      `SELECT c.id, c.created_at,
        COUNT(CASE WHEN o.fulfillment_status != 'cancelled' THEN o.id END) as order_count,
        COALESCE(SUM(CASE WHEN o.fulfillment_status != 'cancelled' THEN o.total ELSE 0 END), 0) as spend
       FROM customers c
       LEFT JOIN orders o ON o.customer_id = c.id
       GROUP BY c.id`
    )
    .all() as Array<{
    id: string;
    created_at: string;
    order_count: number;
    spend: number;
  }>;

  const newCustomersCount = customerSummary.filter(
    (c) => c.created_at >= window.startIso && c.created_at <= window.endIso
  ).length;
  const repeatCustomersCount = customerSummary.filter(
    (c) => c.order_count > 1
  ).length;
  const repeatPurchaseRate =
    customerSummary.length > 0
      ? Math.round((repeatCustomersCount / customerSummary.length) * 100)
      : 0;
  const avgClv =
    customerSummary.length > 0
      ? Math.round(
          customerSummary.reduce((s, c) => s + c.spend, 0) /
            customerSummary.length
        )
      : 0;

  // 4. Inventory Analytics
  const variants = db
    .prepare(
      `SELECT v.stock_qty, v.low_stock_threshold, p.price, p.cost_price
       FROM product_variants v
       JOIN products p ON p.id = v.product_id`
    )
    .all() as Array<{
    stock_qty: number;
    low_stock_threshold: number;
    price: number;
    cost_price: number | null;
  }>;

  const totalStockUnits = variants.reduce((s, v) => s + v.stock_qty, 0);
  const retailValuation = variants.reduce(
    (s, v) => s + v.stock_qty * v.price,
    0
  );
  const costValuation = variants.reduce(
    (s, v) => s + v.stock_qty * (v.cost_price ?? 0),
    0
  );
  const lowStockCount = variants.filter(
    (v) => v.stock_qty > 0 && v.stock_qty <= v.low_stock_threshold
  ).length;
  const outOfStockCount = variants.filter((v) => v.stock_qty === 0).length;
  const totalSoldUnits = validItems.reduce((s, i) => s + i.quantity, 0);
  const sellThroughRate =
    totalSoldUnits + totalStockUnits > 0
      ? Math.round((totalSoldUnits / (totalSoldUnits + totalStockUnits)) * 100)
      : 0;

  // 5. Geographic Analytics
  const countryMap = new Map<
    string,
    { country: string; orders: number; revenue: number }
  >();
  const regionMap = new Map<
    string,
    { region: string; orders: number; revenue: number }
  >();
  let domesticOrders = 0;
  let internationalOrders = 0;

  for (const o of validOrders) {
    const c = o.country || "India";
    if (c.toLowerCase() === "india") domesticOrders += 1;
    else internationalOrders += 1;

    const ce = countryMap.get(c) ?? { country: c, orders: 0, revenue: 0 };
    ce.orders += 1;
    ce.revenue += o.total;
    countryMap.set(c, ce);

    const reg = o.region || "Unspecified";
    const re = regionMap.get(reg) ?? { region: reg, orders: 0, revenue: 0 };
    re.orders += 1;
    re.revenue += o.total;
    regionMap.set(reg, re);
  }

  // 6. Marketing Analytics (strictly from real promotions + orders)
  const promoUsageMap = new Map<
    string,
    { code: string; orders: number; discountGiven: number; attributedRevenue: number }
  >();
  for (const o of validOrders) {
    if (!o.discount_code) continue;
    const curr = promoUsageMap.get(o.discount_code) ?? {
      code: o.discount_code,
      orders: 0,
      discountGiven: 0,
      attributedRevenue: 0,
    };
    curr.orders += 1;
    curr.discountGiven += o.discount_amount;
    curr.attributedRevenue += o.total;
    promoUsageMap.set(o.discount_code, curr);
  }

  if (format === "csv") {
    const lines = [
      "Date,Gross Sales (INR),Net Sales (INR),Discounts (INR),Orders",
      ...salesByDate.map(
        (r) => `${r.date},${r.gross},${r.net},${r.discounts},${r.orders}`
      ),
    ];
    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="donku-analytics-${range}.csv"`,
      },
    });
  }

  return NextResponse.json({
    sales: {
      grossSales,
      netSales,
      prevNetSales,
      discounts,
      refunds,
      aov,
      orderCount: validOrders.length,
      salesByDate,
    },
    products: {
      bestSellingProducts,
      slowMovingProducts,
      sizePopularity,
      colorPopularity,
    },
    customers: {
      totalCustomers: customerSummary.length,
      newCustomersCount,
      repeatCustomersCount,
      repeatPurchaseRate,
      avgClv,
    },
    inventory: {
      totalStockUnits,
      retailValuation,
      costValuation,
      lowStockCount,
      outOfStockCount,
      sellThroughRate,
    },
    geography: {
      byCountry: Array.from(countryMap.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      byRegion: Array.from(regionMap.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      domesticOrders,
      internationalOrders,
    },
    marketing: {
      discountPerformance: Array.from(promoUsageMap.values()).sort(
        (a, b) => b.attributedRevenue - a.attributedRevenue
      ),
      attributedRevenue: Array.from(promoUsageMap.values()).reduce(
        (s, d) => s + d.attributedRevenue,
        0
      ),
      adMetricsAvailable: false,
      adMetricsNote:
        "ROAS and CAC are hidden until Meta / Google Ads integrations are connected.",
    },
    window,
  });
}
