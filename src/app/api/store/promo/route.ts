import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";

const promoCheckSchema = z.object({
  code: z.string().min(1),
  subtotal: z.number().nonnegative(),
  email: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string(),
        collectionSlug: z.string().optional(),
        lineTotal: z.number().nonnegative(),
      })
    )
    .optional(),
});

export interface PromoRecord {
  id: string;
  code: string;
  name: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_value: number;
  scope: "all" | "product" | "collection";
  target_id: string;
  first_order_only: number;
  usage_limit: number | null;
  usage_count: number;
  starts_at: string | null;
  expires_at: string | null;
  active: number;
}

export function evaluatePromotion(input: {
  code: string;
  subtotal: number;
  email?: string;
  items?: Array<{ productId: string; collectionSlug?: string; lineTotal: number }>;
}): { valid: boolean; message: string; discountAmount: number; promo?: PromoRecord } {
  const db = getDb();
  const code = input.code.trim().toUpperCase();
  if (!code) {
    return { valid: false, message: "Enter a promo code.", discountAmount: 0 };
  }

  const promo = db
    .prepare(`SELECT * FROM promotions WHERE UPPER(code) = ?`)
    .get(code) as PromoRecord | undefined;

  if (!promo || promo.active !== 1) {
    return {
      valid: false,
      message: "Promo code is invalid or inactive.",
      discountAmount: 0,
    };
  }

  const now = Date.now();
  if (promo.starts_at && new Date(promo.starts_at).getTime() > now) {
    return {
      valid: false,
      message: "This promotion has not started yet.",
      discountAmount: 0,
    };
  }
  if (promo.expires_at && new Date(promo.expires_at).getTime() < now) {
    return {
      valid: false,
      message: "This promotion has expired.",
      discountAmount: 0,
    };
  }

  if (promo.usage_limit !== null && promo.usage_count >= promo.usage_limit) {
    return {
      valid: false,
      message: "This promo code has reached its redemption limit.",
      discountAmount: 0,
    };
  }

  if (input.subtotal < promo.min_order_value) {
    return {
      valid: false,
      message: `${promo.code} requires a minimum order of ₹${promo.min_order_value.toLocaleString("en-IN")}.`,
      discountAmount: 0,
    };
  }

  if (promo.first_order_only === 1 && input.email) {
    const existingOrders = db
      .prepare(
        `SELECT COUNT(*) as cnt FROM orders WHERE LOWER(customer_email) = ? AND fulfillment_status != 'cancelled'`
      )
      .get(input.email.trim().toLowerCase()) as { cnt: number };
    if (existingOrders.cnt > 0) {
      return {
        valid: false,
        message: `${promo.code} is valid for first-time customers only.`,
        discountAmount: 0,
      };
    }
  }

  let eligibleTotal = input.subtotal;
  if (promo.scope === "product" && input.items) {
    eligibleTotal = input.items
      .filter((i) => i.productId === promo.target_id)
      .reduce((sum, i) => sum + i.lineTotal, 0);
    if (eligibleTotal === 0) {
      return {
        valid: false,
        message: `${promo.code} does not apply to items in your bag.`,
        discountAmount: 0,
      };
    }
  } else if (promo.scope === "collection" && input.items) {
    eligibleTotal = input.items
      .filter((i) => i.collectionSlug === promo.target_id)
      .reduce((sum, i) => sum + i.lineTotal, 0);
    if (eligibleTotal === 0) {
      return {
        valid: false,
        message: `${promo.code} does not apply to collections in your bag.`,
        discountAmount: 0,
      };
    }
  }

  const discountAmount =
    promo.discount_type === "percentage"
      ? Math.round((eligibleTotal * promo.discount_value) / 100)
      : Math.min(promo.discount_value, eligibleTotal);

  return {
    valid: true,
    message:
      promo.discount_type === "percentage"
        ? `${promo.code} applied — ${promo.discount_value}% off.`
        : `${promo.code} applied — ₹${promo.discount_value.toLocaleString("en-IN")} off.`,
    discountAmount,
    promo,
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = promoCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { valid: false, message: "Invalid promo validation request", discountAmount: 0 },
        { status: 400 }
      );
    }

    const result = evaluatePromotion(parsed.data);
    return NextResponse.json({
      valid: result.valid,
      message: result.message,
      discountAmount: result.discountAmount,
    });
  } catch {
    return NextResponse.json(
      { valid: false, message: "Unable to verify promo code", discountAmount: 0 },
      { status: 500 }
    );
  }
}
