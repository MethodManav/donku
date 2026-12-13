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
    "customers",
    format === "csv" ? "export" : "read"
  );
  if (auth.error) return auth.error;

  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const segment = searchParams.get("segment") || "";

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*,
        COUNT(CASE WHEN o.fulfillment_status != 'cancelled' THEN o.id END) as order_count,
        COALESCE(SUM(CASE WHEN o.fulfillment_status != 'cancelled' THEN o.total ELSE 0 END), 0) as total_spent,
        MAX(o.created_at) as last_order_at
       FROM customers c
       LEFT JOIN orders o ON o.customer_id = c.id
       GROUP BY c.id
       ORDER BY total_spent DESC, c.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const filtered = rows.filter((r) => {
    if (segment && r.segment !== segment) return false;
    if (q) {
      const hay = `${r.name} ${r.email} ${r.phone}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (format === "csv") {
    const headers = [
      "Customer ID",
      "Name",
      "Email",
      "Phone",
      "Segment",
      "Orders",
      "Lifetime Spend (INR)",
      "Registered At",
    ];
    const lines = [
      headers.join(","),
      ...filtered.map((r) =>
        [
          r.id,
          r.name,
          r.email,
          r.phone,
          r.segment,
          r.order_count,
          r.total_spent,
          r.created_at,
        ]
          .map(csvEscape)
          .join(",")
      ),
    ];

    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="donku-customers-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({ customers: filtered });
}
