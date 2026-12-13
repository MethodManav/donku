import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const adjustSchema = z.object({
  adjustments: z
    .array(
      z.object({
        variantId: z.string().min(1),
        mode: z.enum(["set", "delta"]).default("delta"),
        quantity: z.number().int(),
        reason: z.string().min(2, "Provide an adjustment reason"),
      })
    )
    .min(1),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi("inventory", "read");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const filter = searchParams.get("filter") || "all";

  const db = getDb();
  const variants = db
    .prepare(
      `SELECT v.*, p.name as product_name, p.slug as product_slug, p.category_slug, p.price, p.cost_price, p.status as product_status
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       ORDER BY v.stock_qty ASC, p.name ASC`
    )
    .all() as Array<{
    id: string;
    product_id: string;
    product_name: string;
    product_slug: string;
    category_slug: string;
    price: number;
    cost_price: number | null;
    product_status: string;
    size: string;
    color_name: string;
    color_hex: string;
    sku: string;
    stock_qty: number;
    low_stock_threshold: number;
    available: number;
    image_url: string;
  }>;

  const filtered = variants.filter((v) => {
    if (filter === "low" && (v.stock_qty === 0 || v.stock_qty > v.low_stock_threshold))
      return false;
    if (filter === "out" && v.stock_qty > 0) return false;
    if (filter === "in" && v.stock_qty <= v.low_stock_threshold) return false;
    if (q) {
      const hay = `${v.product_name} ${v.sku} ${v.color_name} ${v.size}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const transactions = db
    .prepare(
      `SELECT t.*, p.name as product_name
       FROM inventory_transactions t
       LEFT JOIN products p ON p.id = t.product_id
       ORDER BY t.created_at DESC
       LIMIT 60`
    )
    .all();

  const summary = {
    totalSkus: variants.length,
    totalUnits: variants.reduce((s, v) => s + v.stock_qty, 0),
    lowStockCount: variants.filter(
      (v) => v.stock_qty > 0 && v.stock_qty <= v.low_stock_threshold
    ).length,
    outOfStockCount: variants.filter((v) => v.stock_qty === 0).length,
    retailValuation: variants.reduce((s, v) => s + v.stock_qty * v.price, 0),
    costValuation: variants.reduce(
      (s, v) => s + v.stock_qty * (v.cost_price ?? 0),
      0
    ),
  };

  return NextResponse.json({
    variants: filtered,
    transactions,
    summary,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("inventory", "write");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = adjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid stock adjustment" },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date().toISOString();

    const results = db.transaction(() => {
      const out: Array<{ sku: string; previousQty: number; newQty: number }> = [];

      for (const adj of parsed.data.adjustments) {
        const variant = db
          .prepare(`SELECT id, product_id, sku, stock_qty FROM product_variants WHERE id = ?`)
          .get(adj.variantId) as
          | { id: string; product_id: string; sku: string; stock_qty: number }
          | undefined;

        if (!variant) {
          throw new Error(`Variant ${adj.variantId} not found`);
        }

        const previousQty = variant.stock_qty;
        const newQty =
          adj.mode === "set"
            ? Math.max(0, adj.quantity)
            : Math.max(0, previousQty + adj.quantity);
        const delta = newQty - previousQty;

        db.prepare(`UPDATE product_variants SET stock_qty = ? WHERE id = ?`).run(
          newQty,
          variant.id
        );

        db.prepare(
          `INSERT INTO inventory_transactions (
            id, product_id, variant_id, sku, delta, previous_qty, new_qty,
            reason, reference_type, reference_id, actor_id, actor_name, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?, ?, ?)`
        ).run(
          generateId("tx"),
          variant.product_id,
          variant.id,
          variant.sku,
          delta,
          previousQty,
          newQty,
          adj.reason,
          variant.id,
          auth.session.id,
          auth.session.name,
          now
        );

        out.push({ sku: variant.sku, previousQty, newQty });
      }

      return out;
    }).immediate();

    recordAuditLog({
      actor: auth.session,
      action: "inventory.adjusted",
      resourceType: "inventory",
      resourceId: results.map((r) => r.sku).join(","),
      newValue: results,
    });

    revalidateStorefront();
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Inventory adjustment failed" },
      { status: 400 }
    );
  }
}
