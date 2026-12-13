import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const bulkSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  action: z.enum(["publish", "unpublish", "archive", "delete", "price_percent"]),
  percentDelta: z.number().min(-80).max(200).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bulk request" },
        { status: 400 }
      );
    }

    const { ids, action, percentDelta } = parsed.data;
    const requiredAction = action === "delete" ? "delete" : "write";
    const auth = await requireAdminApi("products", requiredAction);
    if (auth.error) return auth.error;

    const db = getDb();
    const now = new Date().toISOString();
    const placeholders = ids.map(() => "?").join(",");

    const runBulk = db.transaction(() => {
      if (action === "publish") {
        db.prepare(
          `UPDATE products SET status = 'active', updated_at = ? WHERE id IN (${placeholders})`
        ).run(now, ...ids);
      } else if (action === "unpublish") {
        db.prepare(
          `UPDATE products SET status = 'draft', updated_at = ? WHERE id IN (${placeholders})`
        ).run(now, ...ids);
      } else if (action === "archive") {
        db.prepare(
          `UPDATE products SET status = 'archived', updated_at = ? WHERE id IN (${placeholders})`
        ).run(now, ...ids);
      } else if (action === "delete") {
        db.prepare(`DELETE FROM products WHERE id IN (${placeholders})`).run(
          ...ids
        );
      } else if (action === "price_percent" && percentDelta !== undefined) {
        const factor = 1 + percentDelta / 100;
        db.prepare(
          `UPDATE products SET price = MAX(99, CAST(ROUND(price * ?) AS INTEGER)), updated_at = ? WHERE id IN (${placeholders})`
        ).run(factor, now, ...ids);
      }
    });

    runBulk();

    recordAuditLog({
      actor: auth.session,
      action: `product.bulk_${action}`,
      resourceType: "product",
      resourceId: ids.join(","),
      newValue: { count: ids.length, action, percentDelta },
    });

    revalidateStorefront();
    return NextResponse.json({ ok: true, affected: ids.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bulk operation failed" },
      { status: 400 }
    );
  }
}
