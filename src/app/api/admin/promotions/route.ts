import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";

const promoSchema = z.object({
  code: z.string().min(2).max(32),
  name: z.string().min(2),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.number().int().positive(),
  minOrderValue: z.number().int().min(0).default(0),
  scope: z.enum(["all", "product", "collection"]).default("all"),
  targetId: z.string().optional().default(""),
  firstOrderOnly: z.boolean().default(false),
  usageLimit: z.number().int().positive().nullable().optional(),
  startsAt: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  active: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireAdminApi("marketing", "read");
  if (auth.error) return auth.error;

  const db = getDb();
  const promotions = db
    .prepare(`SELECT * FROM promotions ORDER BY created_at DESC`)
    .all();

  const subscribers = db
    .prepare(`SELECT COUNT(*) as cnt FROM newsletter_subscribers`)
    .get() as { cnt: number };

  return NextResponse.json({
    promotions,
    newsletterCount: subscribers.cnt,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("marketing", "write");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = promoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid promotion" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.discountType === "percentage" && d.discountValue > 90) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 90%" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = generateId("promo");
    const codeUpper = d.code.trim().toUpperCase();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO promotions (
        id, code, name, discount_type, discount_value, min_order_value,
        scope, target_id, first_order_only, usage_limit, usage_count,
        starts_at, expires_at, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`
    ).run(
      id,
      codeUpper,
      d.name,
      d.discountType,
      d.discountValue,
      d.minOrderValue,
      d.scope,
      d.targetId,
      d.firstOrderOnly ? 1 : 0,
      d.usageLimit ?? null,
      d.startsAt ?? null,
      d.expiresAt ?? null,
      d.active ? 1 : 0,
      now
    );

    recordAuditLog({
      actor: auth.session,
      action: "promotion.created",
      resourceType: "promotion",
      resourceId: codeUpper,
      newValue: { code: codeUpper, discountType: d.discountType, discountValue: d.discountValue },
    });

    return NextResponse.json({ id, code: codeUpper }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create promotion";
    return NextResponse.json(
      { error: msg.includes("UNIQUE") ? "Promo code already exists" : msg },
      { status: msg.includes("UNIQUE") ? 409 : 400 }
    );
  }
}
