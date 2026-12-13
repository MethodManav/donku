import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";

function csvEscape(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "json";

  const auth = await requireAdminApi(
    "orders",
    format === "csv" ? "export" : "read"
  );
  if (auth.error) return auth.error;

  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const status = searchParams.get("status") || "";
  const paymentStatus = searchParams.get("paymentStatus") || "";
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT o.*,
        (SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = o.id) as item_count
       FROM orders o
       ORDER BY o.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const filtered = rows.filter((r) => {
    if (status && r.fulfillment_status !== status) return false;
    if (paymentStatus && r.payment_status !== paymentStatus) return false;
    const created = String(r.created_at || "");
    if (from && created < from) return false;
    if (to && created > `${to}T23:59:59.999Z`) return false;
    if (q) {
      const hay = `${r.order_number} ${r.customer_name} ${r.customer_email} ${r.tracking_number}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (format === "csv") {
    const headers = [
      "Order ID",
      "Date",
      "Customer",
      "Email",
      "Country",
      "Total (INR)",
      "Payment Method",
      "Payment Status",
      "Fulfillment Status",
      "Courier",
      "Tracking",
    ];
    const lines = [
      headers.join(","),
      ...filtered.map((r) =>
        [
          r.order_number,
          r.created_at,
          r.customer_name,
          r.customer_email,
          r.country,
          r.total,
          r.payment_method,
          r.payment_status,
          r.fulfillment_status,
          r.courier,
          r.tracking_number,
        ]
          .map(csvEscape)
          .join(",")
      ),
    ];

    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="donku-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({ orders: filtered });
}
