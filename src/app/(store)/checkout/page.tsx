"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  ShieldCheck,
  Tag,
  ArrowLeft,
  Smartphone,
  CreditCard,
  Banknote,
} from "lucide-react";
import { useStore } from "@/context/store-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatINR, cn } from "@/lib/utils";
import type { OrderDraft } from "@/types/store";

const INDIAN_STATES = [
  "Maharashtra",
  "Delhi",
  "Karnataka",
  "Telangana",
  "Tamil Nadu",
  "Gujarat",
  "Uttar Pradesh",
  "Haryana",
  "West Bengal",
  "Rajasthan",
  "Kerala",
  "Punjab",
  "Madhya Pradesh",
  "Other",
];

interface PlacedOrderSummary {
  orderNumber: string;
  placedAt: string;
  total: number;
  paymentMethod: OrderDraft["paymentMethod"];
  recipient: string;
  city: string;
  itemCount: number;
}

export default function CheckoutPage() {
  const {
    cart,
    isHydrated,
    subtotal,
    discountCode,
    discountAmount,
    shippingFee,
    total,
    applyDiscountCode,
    removeDiscountCode,
    clearCart,
  } = useStore();

  const [form, setForm] = useState<OrderDraft>({
    email: "",
    phone: "",
    fullName: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
    paymentMethod: "upi",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof OrderDraft, string>>>(
    {}
  );
  const [promoInput, setPromoInput] = useState("");
  const [promoMsg, setPromoMsg] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] =
    useState<PlacedOrderSummary | null>(null);

  const updateField = <K extends keyof OrderDraft>(
    key: K,
    value: OrderDraft[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof OrderDraft, string>> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\s+/g, ""))) {
      next.phone = "Enter a valid 10-digit Indian mobile number.";
    }
    if (form.fullName.trim().length < 2) {
      next.fullName = "Enter recipient full name.";
    }
    if (form.addressLine1.trim().length < 5) {
      next.addressLine1 = "Enter complete house/street address.";
    }
    if (form.city.trim().length < 2) {
      next.city = "Enter city name.";
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      next.pincode = "Enter a valid 6-digit PIN code.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyDiscountCode(promoInput, form.email);
    setPromoMsg(res);
    if (res.valid) setPromoInput("");
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || cart.length === 0) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const paymentVerifiedToken =
        form.paymentMethod === "cod"
          ? undefined
          : `VERIFIED_${form.paymentMethod.toUpperCase()}_${Date.now()}`;

      const res = await fetch("/api/store/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          phone: form.phone,
          fullName: form.fullName,
          addressLine1: form.addressLine1,
          addressLine2: form.addressLine2,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          country: "India",
          paymentMethod: form.paymentMethod,
          paymentVerifiedToken,
          discountCode,
          items: cart.map((item) => ({
            productId: item.productId,
            size: item.size,
            colorName: item.color.name,
            quantity: item.quantity,
          })),
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        order?: PlacedOrderSummary;
      };

      if (!res.ok || !payload.order) {
        setSubmitError(payload.error || "Unable to complete checkout.");
        setIsSubmitting(false);
        return;
      }

      try {
        const existingRaw = localStorage.getItem("donku_orders_v1");
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        localStorage.setItem(
          "donku_orders_v1",
          JSON.stringify([
            payload.order,
            ...(Array.isArray(existing) ? existing : []),
          ])
        );
      } catch {
        // Ignore storage error
      }

      clearCart();
      setIsSubmitting(false);
      setCompletedOrder(payload.order);
    } catch {
      setSubmitError("Network error while placing order. Please try again.");
      setIsSubmitting(false);
    }
  };

  if (completedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="border border-neutral-200 bg-[#FAF9F7] p-8 sm:p-12 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" strokeWidth={1.5} />
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-neutral-500">
            Order Confirmed
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-3xl">
            Thank You, {completedOrder.recipient}
          </h1>
          <p className="mt-3 text-sm text-neutral-600">
            Your DONKU order{" "}
            <span className="font-mono font-semibold text-neutral-950">
              {completedOrder.orderNumber}
            </span>{" "}
            has been queued for quality check & dispatch from our Mumbai studio.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4 border-y border-neutral-200 py-5 text-left text-xs sm:grid-cols-4">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                Order ID
              </p>
              <p className="mt-1 font-mono font-semibold text-neutral-950">
                {completedOrder.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                Destination
              </p>
              <p className="mt-1 font-medium text-neutral-950">
                {completedOrder.city}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                Payment
              </p>
              <p className="mt-1 font-medium uppercase text-neutral-950">
                {completedOrder.paymentMethod}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                Total
              </p>
              <p className="mt-1 font-semibold text-neutral-950">
                {formatINR(completedOrder.total)}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/categories/all">
              <Button variant="primary" size="lg">
                Continue Shopping
              </Button>
            </Link>
            <Link href="/account">
              <Button variant="outline" size="lg">
                View Order History
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isHydrated && cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
          Checkout
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950">
          Your Bag is Empty
        </h1>
        <p className="mt-3 text-sm text-neutral-600">
          Add pieces from our latest drop before proceeding to checkout.
        </p>
        <Link href="/categories/new-arrivals" className="mt-7 inline-block">
          <Button variant="primary" size="lg">
            Shop New Arrivals
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            <Link
              href="/categories/all"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500 hover:text-neutral-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Store</span>
            </Link>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-3xl">
              Express Checkout
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs text-neutral-600">
            <Lock className="h-3.5 w-3.5" />
            <span>256-Bit Encrypted Checkout</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Form */}
          <form
            onSubmit={handleSubmitOrder}
            noValidate
            className="space-y-8 lg:col-span-7"
          >
            {/* Contact */}
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-950">
                1. Contact Details
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600">
                    Email Address *
                  </label>
                  <Input
                    type="email"
                    placeholder="arjun@example.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600">
                    Mobile Number (India) *
                  </label>
                  <Input
                    type="tel"
                    placeholder="9820012345"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                  )}
                </div>
              </div>
            </section>

            {/* Delivery Address */}
            <section className="border-t border-neutral-200 pt-8">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-950">
                2. Delivery Address
              </h2>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600">
                    Full Name *
                  </label>
                  <Input
                    type="text"
                    placeholder="Full name for delivery"
                    value={form.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600">
                    Flat, House No., Building, Street *
                  </label>
                  <Input
                    type="text"
                    placeholder="14B, Skyline Heights, Pali Hill"
                    value={form.addressLine1}
                    onChange={(e) =>
                      updateField("addressLine1", e.target.value)
                    }
                  />
                  {errors.addressLine1 && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.addressLine1}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600">
                    Landmark / Locality (Optional)
                  </label>
                  <Input
                    type="text"
                    placeholder="Near Bandra West"
                    value={form.addressLine2}
                    onChange={(e) =>
                      updateField("addressLine2", e.target.value)
                    }
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600">
                      City *
                    </label>
                    <Input
                      type="text"
                      placeholder="Mumbai"
                      value={form.city}
                      onChange={(e) => updateField("city", e.target.value)}
                    />
                    {errors.city && (
                      <p className="mt-1 text-xs text-red-600">{errors.city}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600">
                      State *
                    </label>
                    <select
                      value={form.state}
                      onChange={(e) => updateField("state", e.target.value)}
                      className="h-11 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-neutral-600">
                      PIN Code *
                    </label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="400050"
                      value={form.pincode}
                      onChange={(e) => updateField("pincode", e.target.value)}
                    />
                    {errors.pincode && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.pincode}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section className="border-t border-neutral-200 pt-8">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-950">
                3. Payment Method
              </h2>
              <p className="mt-1 text-xs text-neutral-500">
                Gateway-ready checkout supporting UPI, cards, and Cash on
                Delivery.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  {
                    id: "upi" as const,
                    label: "UPI / GPay / PhonePe",
                    sub: "Instant confirmation",
                    icon: Smartphone,
                  },
                  {
                    id: "card" as const,
                    label: "Credit / Debit Card",
                    sub: "Visa, Mastercard, RuPay",
                    icon: CreditCard,
                  },
                  {
                    id: "cod" as const,
                    label: "Cash on Delivery",
                    sub: "Pay at doorstep",
                    icon: Banknote,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = form.paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField("paymentMethod", opt.id)}
                      className={cn(
                        "flex flex-col items-start border p-4 text-left transition-all cursor-pointer",
                        active
                          ? "border-neutral-950 bg-[#F4F3F0]"
                          : "border-neutral-200 bg-white hover:border-neutral-400"
                      )}
                    >
                      <Icon className="h-4 w-4 text-neutral-950" />
                      <span className="mt-3 text-xs font-semibold uppercase tracking-wider text-neutral-950">
                        {opt.label}
                      </span>
                      <span className="mt-0.5 text-[11px] text-neutral-500">
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {submitError && (
              <div
                role="alert"
                className="border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700"
              >
                {submitError}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="h-13 w-full"
            >
              {isSubmitting
                ? "Authorizing Order..."
                : `Complete Order — ${formatINR(total)}`}
            </Button>
          </form>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5">
            <div className="border border-neutral-200 bg-[#FAF9F7] p-6 sm:p-8 lg:sticky lg:top-24">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-950">
                Order Summary
              </h2>

              <ul className="mt-5 divide-y divide-neutral-200">
                {cart.map((item) => (
                  <li key={item.id} className="flex gap-3.5 py-4">
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-[#F4F3F0]">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-950 text-[10px] font-semibold text-white">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-center">
                      <p className="text-xs font-semibold text-neutral-950 line-clamp-1">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-[11px] uppercase tracking-wider text-neutral-500">
                        {item.size} · {item.color.name}
                      </p>
                    </div>
                    <p className="self-center text-xs font-semibold text-neutral-950">
                      {formatINR(item.price * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              {/* Promo Code */}
              <form
                onSubmit={handleApplyPromo}
                className="mt-4 border-t border-neutral-200 pt-5"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Discount code (DONKU10)"
                    className="h-10 flex-1 border border-neutral-300 bg-white px-3 text-xs uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal focus:border-neutral-950 focus:outline-none"
                  />
                  <Button type="submit" variant="outline" size="sm" className="h-10">
                    Apply
                  </Button>
                </div>
                {promoMsg && (
                  <p
                    className={`mt-1.5 text-[11px] ${
                      promoMsg.valid ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {promoMsg.message}
                  </p>
                )}
                {discountCode && (
                  <div className="mt-2 flex items-center justify-between bg-neutral-900 px-3 py-1.5 text-[11px] text-white">
                    <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
                      <Tag className="h-3 w-3" />
                      {discountCode} Applied
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removeDiscountCode();
                        setPromoMsg(null);
                      }}
                      className="underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </form>

              {/* Totals */}
              <div className="mt-5 space-y-2.5 border-t border-neutral-200 pt-5 text-xs">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600">
                  <span>Shipping</span>
                  <span>
                    {shippingFee === 0
                      ? "Complimentary"
                      : formatINR(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold text-neutral-950">
                  <span>Total (INR)</span>
                  <span>{formatINR(total)}</span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 text-[11px] text-neutral-500">
                <ShieldCheck className="h-4 w-4 text-neutral-700 shrink-0" />
                <span>
                  7-day complimentary size exchange across India.
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
