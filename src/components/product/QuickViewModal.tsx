"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/context/store-context";
import type { Product, Size } from "@/types/store";
import { calculateDiscountPercent, cn, formatINR } from "@/lib/utils";

function QuickViewContent({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { addToCart } = useStore();
  const firstInStock =
    product.sizes.find((s) => !product.outOfStockSizes?.includes(s)) ??
    product.sizes[0];

  const [selectedSize, setSelectedSize] = useState<Size>(firstInStock);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [added, setAdded] = useState(false);

  const color = product.colors[selectedColorIdx] ?? product.colors[0];
  const displayImage = color?.images?.[0] ?? product.images[0];
  const discount = calculateDiscountPercent(
    product.price,
    product.originalPrice
  );

  const handleAdd = () => {
    addToCart(product, selectedSize, color, 1, { openDrawer: true });
    setAdded(true);
    window.setTimeout(() => {
      onClose();
    }, 300);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2">
      {/* Image Column */}
      <div className="relative aspect-[3/4] w-full bg-[#F4F3F0]">
        <Image
          src={displayImage}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, 400px"
          className="object-cover"
        />
        {product.badge && (
          <div className="absolute left-3 top-3">
            <Badge variant="light">{product.badge}</Badge>
          </div>
        )}
      </div>

      {/* Details Column */}
      <div className="flex flex-col justify-between p-6 sm:p-8">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            {product.categoryLabel}
            {product.gsm ? ` · ${product.gsm}` : ""}
          </p>
          <h3 className="mt-1.5 text-xl font-semibold tracking-tight text-neutral-950">
            {product.name}
          </h3>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-lg font-semibold text-neutral-950">
              {formatINR(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-sm text-neutral-400 line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
            {discount && <Badge variant="sale">Save {discount}%</Badge>}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-neutral-600">
            {product.description}
          </p>

          {/* Color Selector */}
          <div className="mt-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-600">
              Color: <span className="text-neutral-950">{color.name}</span>
            </p>
            <div className="mt-2 flex gap-2">
              {product.colors.map((c, idx) => (
                <button
                  key={c.name}
                  type="button"
                  aria-label={c.name}
                  onClick={() => setSelectedColorIdx(idx)}
                  className={cn(
                    "h-6 w-6 rounded-full border cursor-pointer transition-transform",
                    selectedColorIdx === idx
                      ? "border-neutral-950 ring-2 ring-neutral-950 ring-offset-2"
                      : "border-neutral-300 hover:scale-105"
                  )}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div className="mt-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-600">
                Select Size
              </span>
              <span className="text-[10px] text-neutral-500">
                {product.fit}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-6 gap-1.5">
              {product.sizes.map((size) => {
                const isOOS = product.outOfStockSizes?.includes(size);
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={isOOS}
                    onClick={() => setSelectedSize(size)}
                    className={cn(
                      "h-10 text-xs font-medium uppercase tracking-wider border transition-colors cursor-pointer",
                      isOOS
                        ? "border-neutral-200 bg-neutral-100 text-neutral-300 line-through cursor-not-allowed"
                        : active
                          ? "border-neutral-950 bg-neutral-950 text-white"
                          : "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-950"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-7 space-y-3">
          <Button
            variant="primary"
            size="lg"
            onClick={handleAdd}
            className="w-full"
          >
            {added ? (
              <>
                <Check className="h-4 w-4" />
                <span>Added to Bag</span>
              </>
            ) : (
              <span>Add to Bag — {formatINR(product.price)}</span>
            )}
          </Button>

          <Link
            href={`/products/${product.slug}`}
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-700 hover:text-neutral-950"
          >
            <span>View Full Product Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function QuickViewModal() {
  const { quickViewProduct, closeQuickView } = useStore();

  return (
    <Modal
      open={Boolean(quickViewProduct)}
      onClose={closeQuickView}
      title={quickViewProduct?.name ?? "Quick View"}
      className="max-w-3xl p-0"
    >
      {quickViewProduct && (
        <QuickViewContent
          key={quickViewProduct.id}
          product={quickViewProduct}
          onClose={closeQuickView}
        />
      )}
    </Modal>
  );
}
