"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, Tag } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useStore } from "@/context/store-context";
import { formatINR } from "@/lib/utils";

export function CartDrawer() {
  const {
    cart,
    cartCount,
    subtotal,
    discountCode,
    discountAmount,
    shippingFee,
    freeShippingThreshold,
    total,
    isCartOpen,
    closeCart,
    removeFromCart,
    updateQuantity,
    applyDiscountCode,
    removeDiscountCode,
  } = useStore();

  const [promoInput, setPromoInput] = useState("");
  const [promoFeedback, setPromoFeedback] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - Math.max(0, subtotal - discountAmount)
  );
  const progressPercent = Math.min(
    100,
    Math.round(
      (Math.max(0, subtotal - discountAmount) / freeShippingThreshold) * 100
    )
  );

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyDiscountCode(promoInput);
    setPromoFeedback(res);
    if (res.valid) setPromoInput("");
  };

  return (
    <Drawer
      open={isCartOpen}
      onClose={closeCart}
      side="right"
      title={`Shopping Bag (${cartCount})`}
    >
      <div className="flex min-h-full flex-col justify-between">
        <div>
          {/* Free Shipping Bar */}
          <div className="border-b border-neutral-200 bg-[#F9F8F6] px-5 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-800">
              {remainingForFreeShipping === 0 && cart.length > 0
                ? "Unlocked: Complimentary Pan-India Express Shipping"
                : cart.length === 0
                  ? `Free Pan-India shipping on orders above ${formatINR(freeShippingThreshold)}`
                  : `Add ${formatINR(remainingForFreeShipping)} more for complimentary shipping`}
            </p>
            <div className="mt-2 h-1 w-full overflow-hidden bg-neutral-200">
              <div
                className="h-full bg-neutral-950 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Empty State */}
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F4F3F0] text-neutral-500">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <p className="mt-4 text-sm font-semibold uppercase tracking-[0.14em] text-neutral-950">
                Your bag is empty
              </p>
              <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-neutral-500">
                Explore our heavyweight 500 GSM fleece, raw selvedge denim, and
                boxy jersey essentials.
              </p>
              <Link href="/categories/new-arrivals" onClick={closeCart} className="mt-6">
                <Button variant="primary" size="md">
                  Explore Latest Drop
                </Button>
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-200 px-5">
              {cart.map((item) => (
                <li key={item.id} className="flex gap-4 py-5">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="relative h-28 w-22 shrink-0 overflow-hidden bg-[#F4F3F0]"
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="88px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeCart}
                          className="text-sm font-medium text-neutral-950 hover:underline underline-offset-4 line-clamp-1"
                        >
                          {item.name}
                        </Link>
                        <div className="mt-1 flex items-center gap-2 text-[11px] uppercase tracking-wider text-neutral-500">
                          <span>Size: {item.size}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full border border-neutral-300"
                              style={{ backgroundColor: item.color.hex }}
                            />
                            {item.color.name}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 text-neutral-400 transition-colors hover:text-neutral-950 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-neutral-200">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <p className="text-sm font-semibold text-neutral-950">
                        {formatINR(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Cart Footer */}
        {cart.length > 0 && (
          <div className="border-t border-neutral-200 bg-[#FAF9F7] px-5 py-5">
            {/* Discount Code */}
            <form onSubmit={handleApplyPromo} className="mb-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. DONKU10)"
                  className="h-10 flex-1 border border-neutral-300 bg-white px-3 text-xs uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal focus:border-neutral-950 focus:outline-none"
                />
                <Button type="submit" variant="outline" size="sm" className="h-10">
                  Apply
                </Button>
              </div>
              {promoFeedback && (
                <p
                  className={`mt-1.5 text-[11px] ${
                    promoFeedback.valid ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {promoFeedback.message}
                </p>
              )}
              {discountCode && (
                <div className="mt-2 flex items-center justify-between bg-neutral-900 px-3 py-1.5 text-[11px] text-white">
                  <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
                    <Tag className="h-3 w-3" />
                    Code {discountCode} active
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      removeDiscountCode();
                      setPromoFeedback(null);
                    }}
                    className="underline underline-offset-2 hover:text-neutral-300 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            {/* Summary Lines */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({discountCode})</span>
                  <span>-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Shipping</span>
                <span>
                  {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-sm font-semibold text-neutral-950">
                <span>Estimated Total</span>
                <span>{formatINR(total)}</span>
              </div>
              <p className="text-[10px] text-neutral-500">
                Inclusive of all taxes (GST). COD & UPI available at checkout.
              </p>
            </div>

            <Link href="/checkout" onClick={closeCart} className="mt-4 block">
              <Button variant="primary" size="lg" className="w-full justify-between">
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}
      </div>
    </Drawer>
  );
}
