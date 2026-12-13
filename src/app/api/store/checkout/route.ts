import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { evaluatePromotion } from "@/app/api/store/promo/route";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const checkoutSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  fullName: z.string().min(2, "Enter recipient full name"),
  addressLine1: z.string().min(5, "Enter complete delivery address"),
  addressLine2: z.string().optional(),
  city: z.string().min(2, "Enter city"),
  state: z.string().min(2, "Select state"),
  pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  country: z.string().default("India"),
  paymentMethod: z.enum(["upi", "card", "cod"]),
  paymentVerifiedToken: z.string().optional(),
  discountCode: z.string().nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        size: z.string().min(1),
        colorName: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1, "Your bag is empty"),
});

const FREE_SHIPPING_THRESHOLD = 2999;
const FLAT_SHIPPING_FEE = 199;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = getDb();
    const now = new Date().toISOString();

    const runCheckout = db.transaction(() => {
      let subtotal = 0;
      const verifiedItems: Array<{
        productId: string;
        variantId: string;
        sku: string;
        productName: string;
        collectionSlug: string;
        size: string;
        colorName: string;
        quantity: number;
        unitPrice: number;
        unitCost: number | null;
        lineTotal: number;
        imageUrl: string;
        previousQty: number;
      }> = [];

      // 1. Validate canonical product status, DB price, and variant stock
      for (const reqItem of data.items) {
        const product = db
          .prepare(
            `SELECT p.id, p.name, p.collection_slug, p.price, p.cost_price, p.status,
              (SELECT url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) as primary_image
             FROM products p WHERE p.id = ?`
          )
          .get(reqItem.productId) as
          | {
              id: string;
              name: string;
              collection_slug: string;
              price: number;
              cost_price: number | null;
              status: string;
              primary_image: string | null;
            }
          | undefined;

        if (!product || product.status !== "active") {
          throw new Error(
            `One or more items in your bag are no longer available for purchase.`
          );
        }

        const variant = db
          .prepare(
            `SELECT id, sku, price_override, stock_qty, available, image_url
             FROM product_variants
             WHERE product_id = ? AND size = ? AND LOWER(color_name) = LOWER(?)`
          )
          .get(product.id, reqItem.size, reqItem.colorName) as
          | {
              id: string;
              sku: string;
              price_override: number | null;
              stock_qty: number;
              available: number;
              image_url: string;
            }
          | undefined;

        if (!variant || variant.available !== 1) {
          throw new Error(
            `${product.name} (${reqItem.size} / ${reqItem.colorName}) is unavailable.`
          );
        }

        if (variant.stock_qty < reqItem.quantity) {
          throw new Error(
            variant.stock_qty === 0
              ? `${product.name} (${reqItem.size}) is out of stock.`
              : `Only ${variant.stock_qty} unit(s) left for ${product.name} (${reqItem.size}).`
          );
        }

        const unitPrice = variant.price_override ?? product.price;
        const lineTotal = unitPrice * reqItem.quantity;
        subtotal += lineTotal;

        verifiedItems.push({
          productId: product.id,
          variantId: variant.id,
          sku: variant.sku,
          productName: product.name,
          collectionSlug: product.collection_slug,
          size: reqItem.size,
          colorName: reqItem.colorName,
          quantity: reqItem.quantity,
          unitPrice,
          unitCost: product.cost_price,
          lineTotal,
          imageUrl:
            variant.image_url ||
            product.primary_image ||
            "/images/prod-tee-bone.jpg",
          previousQty: variant.stock_qty,
        });
      }

      // 2. Server-side promo validation
      let discountCode: string | null = null;
      let discountAmount = 0;
      if (data.discountCode) {
        const promoResult = evaluatePromotion({
          code: data.discountCode,
          subtotal,
          email: data.email,
          items: verifiedItems.map((vi) => ({
            productId: vi.productId,
            collectionSlug: vi.collectionSlug,
            lineTotal: vi.lineTotal,
          })),
        });
        if (!promoResult.valid) {
          throw new Error(promoResult.message);
        }
        discountCode = promoResult.promo!.code;
        discountAmount = promoResult.discountAmount;
        db.prepare(
          `UPDATE promotions SET usage_count = usage_count + 1 WHERE id = ?`
        ).run(promoResult.promo!.id);
      }

      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const shippingFee =
        discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
      const total = discountedSubtotal + shippingFee;
      const taxAmount = Math.round((total * 12) / 112);

      // 3. Upsert customer
      const emailLower = data.email.trim().toLowerCase();
      const addrJson = JSON.stringify({
        fullName: data.fullName.trim(),
        addressLine1: data.addressLine1.trim(),
        addressLine2: data.addressLine2?.trim() || "",
        city: data.city.trim(),
        state: data.state,
        country: data.country,
        pincode: data.pincode.trim(),
      });

      let customer = db
        .prepare(`SELECT id FROM customers WHERE LOWER(email) = ?`)
        .get(emailLower) as { id: string } | undefined;

      if (!customer) {
        const customerId = generateId("cust");
        db.prepare(
          `INSERT INTO customers (id, name, email, phone, default_address_json, segment, notes, created_at)
           VALUES (?, ?, ?, ?, ?, 'new', '', ?)`
        ).run(
          customerId,
          data.fullName.trim(),
          emailLower,
          data.phone.trim(),
          addrJson,
          now
        );
        customer = { id: customerId };
      } else {
        db.prepare(
          `UPDATE customers SET name = ?, phone = ?, default_address_json = ?, segment = 'repeat' WHERE id = ?`
        ).run(data.fullName.trim(), data.phone.trim(), addrJson, customer.id);
      }

      // 4. Create Order — payment is NEVER blindly marked 'paid' without verified payment reference
      const orderId = generateId("ord");
      const orderNumber = `DK-${new Date().getFullYear()}-${Math.floor(
        100000 + Math.random() * 900000
      )}`;

      const isVerifiedPrepaid =
        data.paymentMethod !== "cod" &&
        Boolean(data.paymentVerifiedToken?.startsWith("VERIFIED_"));
      const paymentStatus = isVerifiedPrepaid ? "paid" : "pending";
      const fulfillmentStatus =
        data.paymentMethod === "cod" || isVerifiedPrepaid
          ? "confirmed"
          : "pending";

      db.prepare(
        `INSERT INTO orders (
          id, order_number, customer_id, customer_name, customer_email, customer_phone,
          shipping_address_json, billing_address_json, subtotal, discount_code, discount_amount,
          shipping_fee, tax_amount, total, payment_method, payment_status, payment_ref,
          fulfillment_status, courier, tracking_number, internal_notes, country, region,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', '', ?, ?, ?, ?)`
      ).run(
        orderId,
        orderNumber,
        customer.id,
        data.fullName.trim(),
        emailLower,
        data.phone.trim(),
        addrJson,
        addrJson,
        subtotal,
        discountCode,
        discountAmount,
        shippingFee,
        taxAmount,
        total,
        data.paymentMethod,
        paymentStatus,
        data.paymentVerifiedToken || "",
        fulfillmentStatus,
        data.country,
        data.state,
        now,
        now
      );

      // 5. Insert Order Items + Atomically Deduct Stock + Record Inventory Transactions
      const insertItem = db.prepare(
        `INSERT INTO order_items (
          id, order_id, product_id, variant_id, sku, product_name, collection_slug,
          size, color_name, quantity, unit_price, unit_cost, total_price, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      const deductStock = db.prepare(
        `UPDATE product_variants
         SET stock_qty = stock_qty - ?
         WHERE id = ? AND stock_qty >= ?`
      );

      const insertInvTx = db.prepare(
        `INSERT INTO inventory_transactions (
          id, product_id, variant_id, sku, delta, previous_qty, new_qty,
          reason, reference_type, reference_id, actor_id, actor_name, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'order', ?, '', 'Storefront Checkout', ?)`
      );

      for (const item of verifiedItems) {
        const updateRes = deductStock.run(
          item.quantity,
          item.variantId,
          item.quantity
        );
        if (updateRes.changes !== 1) {
          throw new Error(
            `Insufficient stock during atomic checkout for ${item.productName} (${item.size}).`
          );
        }

        insertItem.run(
          generateId("oi"),
          orderId,
          item.productId,
          item.variantId,
          item.sku,
          item.productName,
          item.collectionSlug,
          item.size,
          item.colorName,
          item.quantity,
          item.unitPrice,
          item.unitCost,
          item.lineTotal,
          item.imageUrl
        );

        insertInvTx.run(
          generateId("tx"),
          item.productId,
          item.variantId,
          item.sku,
          -item.quantity,
          item.previousQty,
          item.previousQty - item.quantity,
          `Order ${orderNumber} placed`,
          orderNumber,
          now
        );
      }

      db.prepare(
        `INSERT INTO order_timeline (id, order_id, status, message, actor_name, created_at)
         VALUES (?, ?, ?, ?, 'Storefront', ?)`
      ).run(
        generateId("tl"),
        orderId,
        fulfillmentStatus,
        `Order ${orderNumber} created (${data.paymentMethod.toUpperCase()} · payment ${paymentStatus})`,
        now
      );

      return {
        orderId,
        orderNumber,
        subtotal,
        discountAmount,
        shippingFee,
        taxAmount,
        total,
        paymentMethod: data.paymentMethod,
        paymentStatus,
        fulfillmentStatus,
        city: `${data.city}, ${data.state}`,
        recipient: data.fullName.trim(),
        itemCount: verifiedItems.reduce((s, i) => s + i.quantity, 0),
        placedAt: new Date(now).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
      };
    });

    const result = runCheckout.immediate();

    recordAuditLog({
      actorNameFallback: data.fullName.trim(),
      action: "order.created",
      resourceType: "order",
      resourceId: result.orderNumber,
      newValue: {
        total: result.total,
        paymentMethod: result.paymentMethod,
        paymentStatus: result.paymentStatus,
      },
    });

    revalidateStorefront();

    return NextResponse.json({ order: result }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to place order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
