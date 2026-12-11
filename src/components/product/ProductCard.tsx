"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Plus, Check } from "lucide-react";
import type { Product, Size } from "@/types/store";
import { calculateDiscountPercent, cn, formatINR } from "@/lib/utils";
import { useStore } from "@/context/store-context";
import { Badge } from "@/components/ui/badge";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  className?: string;
}

export function ProductCard({
  product,
  priority = false,
  className,
}: ProductCardProps) {
  const { addToCart, openQuickView } = useStore();
  const [showQuickSizes, setShowQuickSizes] = useState(false);
  const [addedSize, setAddedSize] = useState<Size | null>(null);
  const [activeColorIdx, setActiveColorIdx] = useState(0);

  const selectedColor = product.colors[activeColorIdx] ?? product.colors[0];
  const primaryImage = selectedColor?.images?.[0] ?? product.images[0];
  const secondaryImage = product.images[1] ?? null;
  const discount = calculateDiscountPercent(
    product.price,
    product.originalPrice
  );

  const handleQuickAdd = (e: React.MouseEvent, size: Size) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, size, selectedColor, 1, { openDrawer: true });
    setAddedSize(size);
    setShowQuickSizes(false);
    window.setTimeout(() => setAddedSize(null), 1500);
  };

  return (
    <article
      className={cn("group relative flex flex-col", className)}
      onMouseLeave={() => setShowQuickSizes(false)}
    >
      {/* Image Frame */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F4F3F0]">
        <Link
          href={`/products/${product.slug}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
        >
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={cn(
              "object-cover object-center transition-all duration-700 ease-out",
              secondaryImage
                ? "group-hover:opacity-0 group-hover:scale-[1.03]"
                : "group-hover:scale-[1.04]"
            )}
          />
          {secondaryImage && (
            <Image
              src={secondaryImage}
              alt={`${product.name} alternate view`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover object-center opacity-0 scale-[1.02] transition-all duration-700 ease-out group-hover:opacity-100 group-hover:scale-100"
            />
          )}
        </Link>

        {/* Top-left Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex flex-wrap gap-1.5">
          {product.badge && (
            <Badge
              variant={
                product.badge === "Limited Drop" ? "default" : "light"
              }
            >
              {product.badge}
            </Badge>
          )}
          {discount && <Badge variant="sale">-{discount}%</Badge>}
        </div>

        {/* Top-right Quick View Icon */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openQuickView(product);
          }}
          aria-label={`Quick view ${product.name}`}
          className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center bg-white/90 text-neutral-900 opacity-100 transition-all duration-200 hover:bg-neutral-950 hover:text-white md:opacity-0 md:group-hover:opacity-100 cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>

        {/* Bottom Quick Add Bar */}
        <div className="absolute inset-x-2.5 bottom-2.5 z-10">
          {!showQuickSizes ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (product.sizes.length === 1) {
                  handleQuickAdd(e, product.sizes[0]);
                } else {
                  setShowQuickSizes(true);
                }
              }}
              className="flex h-9 w-full items-center justify-center gap-1.5 bg-white/95 text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-950 backdrop-blur-sm transition-all duration-200 hover:bg-neutral-950 hover:text-white md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 cursor-pointer border border-neutral-200/80"
            >
              {addedSize ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Added ({addedSize})</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Quick Add</span>
                </>
              )}
            </button>
          ) : (
            <div
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className="bg-white/95 p-2 backdrop-blur-md border border-neutral-200 shadow-lg"
            >
              <p className="mb-1.5 text-center text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-500">
                Select Size
              </p>
              <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
                {product.sizes.map((size) => {
                  const isOOS = product.outOfStockSizes?.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={isOOS}
                      onClick={(e) => handleQuickAdd(e, size)}
                      className={cn(
                        "h-7 text-[10px] font-medium uppercase tracking-wider transition-colors cursor-pointer",
                        isOOS
                          ? "bg-neutral-100 text-neutral-300 line-through cursor-not-allowed"
                          : "border border-neutral-200 bg-white text-neutral-900 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
                      )}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Product Metadata */}
      <div className="mt-3 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.16em] text-neutral-500">
            {product.gsm ? `${product.categoryLabel} · ${product.gsm}` : product.categoryLabel}
          </span>
          {product.colors.length > 1 && (
            <div className="flex items-center gap-1.5">
              {product.colors.map((color, idx) => (
                <button
                  key={color.name}
                  type="button"
                  aria-label={`Select color ${color.name}`}
                  onClick={() => setActiveColorIdx(idx)}
                  className={cn(
                    "h-3 w-3 rounded-full border transition-transform cursor-pointer",
                    activeColorIdx === idx
                      ? "border-neutral-950 scale-110 ring-1 ring-neutral-950 ring-offset-1"
                      : "border-neutral-300 hover:scale-110"
                  )}
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="text-sm font-medium tracking-tight text-neutral-950 transition-colors hover:text-neutral-600 line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-neutral-950">
            {formatINR(product.price)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-neutral-400 line-through">
              {formatINR(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
