import type Database from "better-sqlite3";
import crypto from "node:crypto";
import { CATEGORIES } from "@/data/categories";
import { ANNOUNCEMENTS, COLLECTIONS, HERO_CAMPAIGNS } from "@/data/collections";
import { INFO_PAGES } from "@/data/policies";
import { PRODUCTS } from "@/data/products";
import { hashPassword } from "@/lib/auth/crypto";

function daysAgoIso(days: number, hour = 14): string {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  d.setUTCHours(hour, 15, 0, 0);
  return d.toISOString();
}

export function seedDatabaseIfEmpty(db: Database.Database): void {
  const staffCountRow = db
    .prepare("SELECT COUNT(*) as cnt FROM staff_users")
    .get() as { cnt: number };

  if (staffCountRow.cnt > 0) {
    return;
  }

  const now = new Date().toISOString();
  const seedAll = () => {
    // 1. Staff Users (one for every RBAC role)
    const defaultAdminEmail =
      process.env.ADMIN_DEFAULT_EMAIL || "admin@donku.in";
    const defaultAdminPass =
      process.env.ADMIN_DEFAULT_PASSWORD || "DonkuAdmin#2026";

    const staffSeeds = [
      {
        id: "staff_super",
        name: "Manav Behera",
        email: defaultAdminEmail,
        password: defaultAdminPass,
        role: "super_admin",
      },
      {
        id: "staff_admin",
        name: "Rohan Kapoor",
        email: "ops@donku.in",
        password: "DonkuStaff#2026",
        role: "admin",
      },
      {
        id: "staff_product",
        name: "Ananya Nair",
        email: "product@donku.in",
        password: "DonkuStaff#2026",
        role: "product_manager",
      },
      {
        id: "staff_order",
        name: "Vikram Desai",
        email: "orders@donku.in",
        password: "DonkuStaff#2026",
        role: "order_manager",
      },
      {
        id: "staff_marketing",
        name: "Tara Sharma",
        email: "marketing@donku.in",
        password: "DonkuStaff#2026",
        role: "marketing_manager",
      },
      {
        id: "staff_analyst",
        name: "Kabir Mehta",
        email: "analyst@donku.in",
        password: "DonkuStaff#2026",
        role: "analyst",
      },
    ];

    const insertStaff = db.prepare(`
      INSERT INTO staff_users (id, name, email, password_hash, role, custom_permissions_json, active, created_at)
      VALUES (?, ?, ?, ?, ?, NULL, 1, ?)
    `);

    for (const s of staffSeeds) {
      insertStaff.run(
        s.id,
        s.name,
        s.email.toLowerCase(),
        hashPassword(s.password),
        s.role,
        now
      );
    }

    // 2. Categories
    const insertCategory = db.prepare(`
      INSERT INTO categories (id, slug, name, parent_id, tagline, image, display_order, published, created_at)
      VALUES (?, ?, ?, NULL, ?, ?, ?, 1, ?)
    `);
    CATEGORIES.forEach((cat, idx) => {
      insertCategory.run(
        `cat_${cat.slug}`,
        cat.slug,
        cat.name,
        cat.tagline,
        cat.image,
        idx + 1,
        now
      );
    });

    // 3. Collections
    const insertCollection = db.prepare(`
      INSERT INTO collections (id, slug, name, season, tagline, description, image, hero_image, display_order, published, seo_title, seo_description, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    COLLECTIONS.forEach((col, idx) => {
      insertCollection.run(
        `col_${col.slug}`,
        col.slug,
        col.name,
        col.season,
        col.tagline,
        col.description,
        col.image,
        col.heroImage,
        idx + 1,
        `${col.name} | DONKU`,
        col.description,
        now
      );
    });

    // 4. Products, Images & Variants
    const insertProduct = db.prepare(`
      INSERT INTO products (
        id, slug, name, subtitle, short_description, description, brand,
        category_slug, collection_slug, price, compare_at_price, cost_price, currency,
        status, featured, is_new_arrival, is_bestseller, badge, gsm, fit, model_note,
        fabric_details_json, wash_care_json, tags_json, size_guide_type,
        seo_title, seo_description, popularity_score, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'DONKU', ?, ?, ?, ?, ?, 'INR', 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertImage = db.prepare(`
      INSERT INTO product_images (id, product_id, url, is_primary, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `);

    const insertVariant = db.prepare(`
      INSERT INTO product_variants (
        id, product_id, size, color_name, color_hex, sku, barcode,
        price_override, stock_qty, low_stock_threshold, image_url, available
      ) VALUES (?, ?, ?, ?, ?, ?, '', NULL, ?, 5, ?, 1)
    `);

    const insertInvTx = db.prepare(`
      INSERT INTO inventory_transactions (
        id, product_id, variant_id, sku, delta, previous_qty, new_qty,
        reason, reference_type, reference_id, actor_id, actor_name, created_at
      ) VALUES (?, ?, ?, ?, ?, 0, ?, 'Initial seed stock', 'seed', 'seed_init', 'staff_super', 'Manav Behera', ?)
    `);

    const variantIdByLookup = new Map<string, { variantId: string; sku: string; cost: number; stock: number }>();

    PRODUCTS.forEach((prod, pIdx) => {
      const costPrice = Math.round(prod.price * 0.42);
      const createdIso = prod.createdAt
        ? `${prod.createdAt}T10:00:00.000Z`
        : now;

      insertProduct.run(
        prod.id,
        prod.slug,
        prod.name,
        prod.subtitle,
        prod.subtitle,
        prod.description,
        prod.category,
        prod.collection,
        prod.price,
        prod.originalPrice ?? null,
        costPrice,
        prod.isBestseller ? 1 : 0,
        prod.isNewArrival ? 1 : 0,
        prod.isBestseller ? 1 : 0,
        prod.badge ?? null,
        prod.gsm ?? null,
        prod.fit,
        prod.modelNote,
        JSON.stringify(prod.fabricDetails),
        JSON.stringify(prod.washCare),
        JSON.stringify([prod.categoryLabel, prod.collection, prod.gsm ?? "Core"].filter(Boolean)),
        prod.sizeGuideType,
        `${prod.name} | DONKU`,
        `${prod.name} — ${prod.subtitle}. ${prod.description.slice(0, 110)}`,
        prod.popularityScore,
        createdIso,
        now
      );

      prod.images.forEach((url, imgIdx) => {
        insertImage.run(
          `img_${prod.id}_${imgIdx}`,
          prod.id,
          url,
          imgIdx === 0 ? 1 : 0,
          imgIdx
        );
      });

      prod.colors.forEach((color, cIdx) => {
        const colorCode = color.name
          .replace(/[^A-Za-z]/g, "")
          .slice(0, 3)
          .toUpperCase();
        prod.sizes.forEach((size, sIdx) => {
          const isOOS = prod.outOfStockSizes?.includes(size) ?? false;
          // Create realistic varied stock including a few low-stock SKUs for alerts
          const stockQty = isOOS
            ? 0
            : (pIdx + cIdx + sIdx) % 7 === 0
              ? 3
              : 14 + ((pIdx * 3 + sIdx * 2) % 18);
          const variantId = `var_${prod.id}_${cIdx}_${size}`;
          const sku = `DK-${prod.id.toUpperCase().replace("DK-", "")}-${colorCode}-${size}`;
          const variantImg = color.images?.[0] ?? prod.images[0];

          insertVariant.run(
            variantId,
            prod.id,
            size,
            color.name,
            color.hex,
            sku,
            stockQty,
            variantImg
          );

          insertInvTx.run(
            `tx_seed_${variantId}`,
            prod.id,
            variantId,
            sku,
            stockQty,
            stockQty,
            createdIso
          );

          variantIdByLookup.set(`${prod.id}:${size}:${color.name}`, {
            variantId,
            sku,
            cost: costPrice,
            stock: stockQty,
          });
        });
      });
    });

    // 5. Promotions
    const insertPromo = db.prepare(`
      INSERT INTO promotions (
        id, code, name, discount_type, discount_value, min_order_value,
        scope, target_id, first_order_only, usage_limit, usage_count,
        starts_at, expires_at, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    insertPromo.run(
      "promo_donku10",
      "DONKU10",
      "Welcome 10% Off",
      "percentage",
      10,
      0,
      "all",
      "",
      0,
      500,
      4,
      daysAgoIso(60),
      daysAgoIso(-180),
      now
    );
    insertPromo.run(
      "promo_firstdrop",
      "FIRSTDROP",
      "First Drop ₹500 Off",
      "fixed",
      500,
      2000,
      "all",
      "",
      1,
      300,
      2,
      daysAgoIso(45),
      daysAgoIso(-120),
      now
    );
    insertPromo.run(
      "promo_built15",
      "BUILT15",
      "Heavyweight Bundle 15% Off",
      "percentage",
      15,
      5000,
      "all",
      "",
      0,
      200,
      2,
      daysAgoIso(30),
      daysAgoIso(-90),
      now
    );

    // 6. Customers & Orders (real historical data for Overview & Analytics)
    const customerSeeds = [
      {
        id: "cust_01",
        name: "Aarav Deshmukh",
        email: "aarav.d@example.in",
        phone: "9820112233",
        city: "Mumbai",
        state: "Maharashtra",
        country: "India",
        pincode: "400050",
        addressLine1: "14B, Pali Hill Residences, Bandra West",
        segment: "vip",
        daysAgo: 42,
      },
      {
        id: "cust_02",
        name: "Zoya Khan",
        email: "zoya.khan@example.in",
        phone: "9811223344",
        city: "New Delhi",
        state: "Delhi",
        country: "India",
        pincode: "110016",
        addressLine1: "C-42, Hauz Khas Enclave",
        segment: "repeat",
        daysAgo: 35,
      },
      {
        id: "cust_03",
        name: "Devansh Reddy",
        email: "devansh.r@example.in",
        phone: "9849011223",
        city: "Hyderabad",
        state: "Telangana",
        country: "India",
        pincode: "500034",
        addressLine1: "Plot 88, Jubilee Hills Road No. 10",
        segment: "repeat",
        daysAgo: 21,
      },
      {
        id: "cust_04",
        name: "Meera Krishnan",
        email: "meera.k@example.in",
        phone: "9845099887",
        city: "Bengaluru",
        state: "Karnataka",
        country: "India",
        pincode: "560038",
        addressLine1: "72, 12th Main Indiranagar",
        segment: "new",
        daysAgo: 10,
      },
      {
        id: "cust_05",
        name: "Rishabh Patel",
        email: "rishabh.p@example.in",
        phone: "9898077665",
        city: "Ahmedabad",
        state: "Gujarat",
        country: "India",
        pincode: "380054",
        addressLine1: "19, Sindhu Bhavan Enclave",
        segment: "new",
        daysAgo: 4,
      },
      {
        id: "cust_06",
        name: "Karan Gill",
        email: "karan.g@example.co.uk",
        phone: "447700900123",
        city: "London",
        state: "Greater London",
        country: "United Kingdom",
        pincode: "E1 6AN",
        addressLine1: "28 Redchurch Street, Shoreditch",
        segment: "vip",
        daysAgo: 6,
      },
    ];

    const insertCustomer = db.prepare(`
      INSERT INTO customers (id, name, email, phone, default_address_json, segment, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, '', ?)
    `);

    for (const c of customerSeeds) {
      insertCustomer.run(
        c.id,
        c.name,
        c.email,
        c.phone,
        JSON.stringify({
          fullName: c.name,
          addressLine1: c.addressLine1,
          city: c.city,
          state: c.state,
          country: c.country,
          pincode: c.pincode,
        }),
        c.segment,
        daysAgoIso(c.daysAgo)
      );
    }

    const orderSeeds = [
      {
        id: "ord_1001",
        orderNumber: "DK-2026-1001",
        customer: customerSeeds[0],
        daysAgo: 38,
        paymentMethod: "upi",
        paymentStatus: "paid",
        fulfillmentStatus: "delivered",
        discountCode: "DONKU10",
        courier: "BlueDart Air",
        trackingNumber: "BD88492011IN",
        items: [
          { prodId: "dk-hd-01", size: "L", color: "Washed Charcoal", qty: 1 },
          { prodId: "dk-ts-01", size: "L", color: "Bone Cream", qty: 2 },
        ],
      },
      {
        id: "ord_1002",
        orderNumber: "DK-2026-1002",
        customer: customerSeeds[1],
        daysAgo: 29,
        paymentMethod: "card",
        paymentStatus: "paid",
        fulfillmentStatus: "delivered",
        discountCode: "BUILT15",
        courier: "Delhivery Express",
        trackingNumber: "DL44910288IN",
        items: [
          { prodId: "dk-jk-01", size: "M", color: "Obsidian Black", qty: 1 },
          { prodId: "dk-cg-01", size: "M", color: "Slate Grey", qty: 1 },
        ],
      },
      {
        id: "ord_1003",
        orderNumber: "DK-2026-1003",
        customer: customerSeeds[0],
        daysAgo: 18,
        paymentMethod: "upi",
        paymentStatus: "paid",
        fulfillmentStatus: "delivered",
        discountCode: null,
        courier: "BlueDart Air",
        trackingNumber: "BD88495532IN",
        items: [
          { prodId: "dk-jn-01", size: "L", color: "Deep Indigo", qty: 1 },
          { prodId: "dk-ac-01", size: "M", color: "Obsidian Black", qty: 1 },
        ],
      },
      {
        id: "ord_1004",
        orderNumber: "DK-2026-1004",
        customer: customerSeeds[2],
        daysAgo: 14,
        paymentMethod: "cod",
        paymentStatus: "paid",
        fulfillmentStatus: "delivered",
        discountCode: "FIRSTDROP",
        courier: "Delhivery Express",
        trackingNumber: "DL44919901IN",
        items: [
          { prodId: "dk-hd-02", size: "M", color: "Bone Cream", qty: 1 },
        ],
      },
      {
        id: "ord_1005",
        orderNumber: "DK-2026-1005",
        customer: customerSeeds[3],
        daysAgo: 8,
        paymentMethod: "upi",
        paymentStatus: "paid",
        fulfillmentStatus: "shipped",
        discountCode: "DONKU10",
        courier: "BlueDart Air",
        trackingNumber: "BD88497710IN",
        items: [
          { prodId: "dk-sw-01", size: "S", color: "Espresso Brown", qty: 1 },
          { prodId: "dk-sh-01", size: "S", color: "Washed Ecru", qty: 1 },
        ],
      },
      {
        id: "ord_1006",
        orderNumber: "DK-2026-1006",
        customer: customerSeeds[5],
        daysAgo: 5,
        paymentMethod: "card",
        paymentStatus: "paid",
        fulfillmentStatus: "packed",
        discountCode: "BUILT15",
        courier: "DHL Express Worldwide",
        trackingNumber: "DHL9920184GB",
        items: [
          { prodId: "dk-jk-02", size: "L", color: "Obsidian Black", qty: 1 },
          { prodId: "dk-hd-01", size: "L", color: "Washed Charcoal", qty: 1 },
        ],
      },
      {
        id: "ord_1007",
        orderNumber: "DK-2026-1007",
        customer: customerSeeds[4],
        daysAgo: 2,
        paymentMethod: "upi",
        paymentStatus: "paid",
        fulfillmentStatus: "processing",
        discountCode: null,
        courier: "",
        trackingNumber: "",
        items: [
          { prodId: "dk-ts-02", size: "M", color: "Washed Charcoal", qty: 2 },
        ],
      },
      {
        id: "ord_1008",
        orderNumber: "DK-2026-1008",
        customer: customerSeeds[2],
        daysAgo: 0,
        paymentMethod: "cod",
        paymentStatus: "pending",
        fulfillmentStatus: "confirmed",
        discountCode: null,
        courier: "",
        trackingNumber: "",
        items: [
          { prodId: "dk-cg-01", size: "L", color: "Slate Grey", qty: 1 },
        ],
      },
    ];

    const insertOrder = db.prepare(`
      INSERT INTO orders (
        id, order_number, customer_id, customer_name, customer_email, customer_phone,
        shipping_address_json, billing_address_json, subtotal, discount_code, discount_amount,
        shipping_fee, tax_amount, total, payment_method, payment_status, payment_ref,
        fulfillment_status, courier, tracking_number, internal_notes, country, region,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?)
    `);

    const insertOrderItem = db.prepare(`
      INSERT INTO order_items (
        id, order_id, product_id, variant_id, sku, product_name, collection_slug,
        size, color_name, quantity, unit_price, unit_cost, total_price, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertTimeline = db.prepare(`
      INSERT INTO order_timeline (id, order_id, status, message, actor_name, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const o of orderSeeds) {
      const createdAt = daysAgoIso(o.daysAgo, 11);
      let subtotal = 0;
      const lineRecords: Array<{
        prod: (typeof PRODUCTS)[number];
        size: string;
        color: string;
        qty: number;
        variantId: string;
        sku: string;
        cost: number;
      }> = [];

      for (const item of o.items) {
        const prod = PRODUCTS.find((p) => p.id === item.prodId)!;
        const lookup = variantIdByLookup.get(
          `${prod.id}:${item.size}:${item.color}`
        );
        subtotal += prod.price * item.qty;
        lineRecords.push({
          prod,
          size: item.size,
          color: item.color,
          qty: item.qty,
          variantId: lookup?.variantId ?? "",
          sku: lookup?.sku ?? `DK-${prod.id}`,
          cost: lookup?.cost ?? Math.round(prod.price * 0.42),
        });
      }

      let discountAmount = 0;
      if (o.discountCode === "DONKU10") discountAmount = Math.round(subtotal * 0.1);
      else if (o.discountCode === "FIRSTDROP") discountAmount = Math.min(500, subtotal);
      else if (o.discountCode === "BUILT15") discountAmount = Math.round(subtotal * 0.15);

      const discounted = Math.max(0, subtotal - discountAmount);
      const shippingFee = discounted >= 2999 ? 0 : 199;
      const total = discounted + shippingFee;
      const taxAmount = Math.round((total * 12) / 112);

      const addrJson = JSON.stringify({
        fullName: o.customer.name,
        addressLine1: o.customer.addressLine1,
        city: o.customer.city,
        state: o.customer.state,
        country: o.customer.country,
        pincode: o.customer.pincode,
      });

      insertOrder.run(
        o.id,
        o.orderNumber,
        o.customer.id,
        o.customer.name,
        o.customer.email,
        o.customer.phone,
        addrJson,
        addrJson,
        subtotal,
        o.discountCode,
        discountAmount,
        shippingFee,
        taxAmount,
        total,
        o.paymentMethod,
        o.paymentStatus,
        o.paymentStatus === "paid" ? `PAY_${o.orderNumber}` : "",
        o.fulfillmentStatus,
        o.courier,
        o.trackingNumber,
        o.customer.country,
        o.customer.state,
        createdAt,
        createdAt
      );

      lineRecords.forEach((lr, idx) => {
        insertOrderItem.run(
          `oi_${o.id}_${idx}`,
          o.id,
          lr.prod.id,
          lr.variantId || null,
          lr.sku,
          lr.prod.name,
          lr.prod.collection,
          lr.size,
          lr.color,
          lr.qty,
          lr.prod.price,
          lr.cost,
          lr.prod.price * lr.qty,
          lr.prod.images[0]
        );
      });

      insertTimeline.run(
        `tl_${o.id}_1`,
        o.id,
        "confirmed",
        `Order ${o.orderNumber} received via ${o.paymentMethod.toUpperCase()}`,
        "System",
        createdAt
      );
      if (o.fulfillmentStatus !== "confirmed") {
        insertTimeline.run(
          `tl_${o.id}_2`,
          o.id,
          o.fulfillmentStatus,
          `Status updated to ${o.fulfillmentStatus}`,
          "Vikram Desai",
          daysAgoIso(Math.max(0, o.daysAgo - 1), 16)
        );
      }
    }

    // 7. Returns & Exchange Requests
    const insertReturn = db.prepare(`
      INSERT INTO returns (
        id, return_number, order_id, order_number, customer_id, customer_name,
        request_type, reason, condition_note, inspection_passed, restocked,
        status, refund_amount, items_json, admin_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertReturn.run(
      "ret_01",
      "RET-2026-014",
      "ord_1001",
      "DK-2026-1001",
      "cust_01",
      "Aarav Deshmukh",
      "exchange",
      "Size too oversized — requesting M instead of L",
      "Unworn with tags intact",
      0,
      0,
      "approved",
      0,
      JSON.stringify([
        {
          productId: "dk-ts-01",
          productName: "Brutalist 260 Boxy Tee",
          size: "L",
          colorName: "Bone Cream",
          quantity: 1,
          unitPrice: 2499,
        },
      ]),
      "Pickup scheduled via BlueDart",
      daysAgoIso(3),
      daysAgoIso(2)
    );

    insertReturn.run(
      "ret_02",
      "RET-2026-015",
      "ord_1004",
      "DK-2026-1004",
      "cust_03",
      "Devansh Reddy",
      "return",
      "Changed mind on colorway",
      "Awaiting parcel arrival for quality inspection",
      0,
      0,
      "requested",
      4799,
      JSON.stringify([
        {
          productId: "dk-hd-02",
          productName: "Monolith Bone Heavy Hoodie",
          size: "M",
          colorName: "Bone Cream",
          quantity: 1,
          unitPrice: 5299,
        },
      ]),
      "",
      daysAgoIso(1),
      daysAgoIso(1)
    );

    // 8. Storefront CMS Configuration (single source of truth)
    const insertConfig = db.prepare(`
      INSERT INTO storefront_config (key, value_json, draft_json, updated_at)
      VALUES (?, ?, NULL, ?)
    `);

    insertConfig.run("announcements", JSON.stringify(ANNOUNCEMENTS), now);
    insertConfig.run("hero_campaigns", JSON.stringify(HERO_CAMPAIGNS), now);
    insertConfig.run(
      "homepage_layout",
      JSON.stringify({
        sections: [
          { id: "hero", label: "Hero Campaign Banner", visible: true, order: 1 },
          { id: "categories", label: "Shop by Category", visible: true, order: 2 },
          { id: "latest_drops", label: "Latest Drops Carousel", visible: true, order: 3 },
          { id: "featured_collections", label: "Featured Collections", visible: true, order: 4 },
          { id: "bestsellers", label: "Bestsellers Grid", visible: true, order: 5 },
          { id: "brand_story", label: "Brand Story", visible: true, order: 6 },
          { id: "newsletter", label: "Newsletter Dispatch", visible: true, order: 7 },
        ],
        featuredCollectionSlugs: COLLECTIONS.map((c) => c.slug),
        brandStory: {
          eyebrow: "Brand Identity · Built Different",
          headline: "Engineered Weight. Unapologetic Form.",
          bodyPrimary:
            "DONKU was founded on an obsession with tactile permanence. Every silhouette starts from custom-knitted Indian organic cotton yarns, calibrated down to collar rib recovery, shoulder drop angle, and pigment wash patina.",
          bodySecondary:
            "We reject disposable fast fashion. Our drops are produced in measured runs designed to anchor your wardrobe across years—not weeks.",
          image: "/images/col-monolith-heavy.jpg",
          badgeText: "Atelier Mumbai · Est. India",
        },
      }),
      now
    );

    insertConfig.run(
      "navigation",
      JSON.stringify({
        headerLinks: [
          { label: "New Arrivals", href: "/categories/new-arrivals" },
          { label: "Bestsellers", href: "/categories/bestsellers" },
        ],
        footerShopLinks: [
          { label: "New Arrivals", href: "/categories/new-arrivals" },
          { label: "Bestsellers", href: "/categories/bestsellers" },
          { label: "T-Shirts", href: "/categories/t-shirts" },
          { label: "Hoodies", href: "/categories/hoodies" },
          { label: "Jackets", href: "/categories/jackets" },
        ],
        socialLinks: {
          instagram: "https://instagram.com",
          youtube: "https://youtube.com",
          x: "https://x.com",
        },
        locationText: "Lower Parel, Mumbai · Shipping Pan-India",
      }),
      now
    );

    insertConfig.run("info_pages", JSON.stringify(INFO_PAGES), now);
    insertConfig.run(
      "global_seo",
      JSON.stringify({
        title: "DONKU — Built Different | Made To Last · Premium Indian Streetwear",
        description:
          "DONKU is an architectural Indian luxury streetwear label crafting 500 GSM French terry hoodies, 260 GSM boxy tees, wide-leg selvedge denim, and utility outerwear.",
        ogImage: "/images/hero-1.jpg",
      }),
      now
    );

    // 9. Initial Audit Log entries
    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (
        id, actor_id, actor_name, actor_role, action, resource_type, resource_id,
        previous_value_json, new_value_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
    `);

    insertAudit.run(
      `aud_${crypto.randomUUID().slice(0, 8)}`,
      "staff_super",
      "Manav Behera",
      "super_admin",
      "system.seed",
      "storefront",
      "donku_core",
      JSON.stringify({ productsSeeded: PRODUCTS.length, collectionsSeeded: COLLECTIONS.length }),
      daysAgoIso(2)
    );
    insertAudit.run(
      `aud_${crypto.randomUUID().slice(0, 8)}`,
      "staff_order",
      "Vikram Desai",
      "order_manager",
      "order.status_updated",
      "order",
      "DK-2026-1005",
      JSON.stringify({ fulfillmentStatus: "shipped", courier: "BlueDart Air" }),
      daysAgoIso(1)
    );
  };

  seedAll();
}
