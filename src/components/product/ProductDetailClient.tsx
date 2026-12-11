"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Minus,
  Plus,
  Ruler,
  Truck,
  RefreshCw,
  ShieldCheck,
  ZoomIn,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Product, Size } from "@/types/store";
import { SIZE_GUIDES } from "@/data/products";
import { calculateDiscountPercent, cn, formatINR } from "@/lib/utils";
import { useStore } from "@/context/store-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccordionItem } from "@/components/ui/accordion";
import { Modal } from "@/components/ui/modal";
import { ProductCard } from "@/components/product/ProductCard";

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
}

export function ProductDetailClient({
  product,
  relatedProducts,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { addToCart } = useStore();

  const firstInStock =
    product.sizes.find((s) => !product.outOfStockSizes?.includes(s)) ??
    product.sizes[0];

  const [selectedSize, setSelectedSize] = useState<Size>(firstInStock);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const selectedColor = product.colors[selectedColorIdx] ?? product.colors[0];
  const galleryImages = React.useMemo(() => {
    const colorImgs = selectedColor?.images ?? [];
    const combined = [...colorImgs, ...product.images];
    return Array.from(new Set(combined));
  }, [selectedColor, product.images]);

  const currentImage = galleryImages[activeImageIdx] ?? galleryImages[0];
  const discount = calculateDiscountPercent(
    product.price,
    product.originalPrice
  );
  const sizeGuide = SIZE_GUIDES[product.sizeGuideType];

  const handleAddToCart = () => {
    addToCart(product, selectedSize, selectedColor, quantity, {
      openDrawer: true,
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    addToCart(product, selectedSize, selectedColor, quantity, {
      openDrawer: false,
    });
    router.push("/checkout");
  };

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-500"
        >
          <Link href="/" className="hover:text-neutral-950">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/categories/${product.category}`}
            className="hover:text-neutral-950"
          >
            {product.categoryLabel}
          </Link>
          <span>/</span>
          <span className="text-neutral-950">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Large Product Image Gallery */}
          <div className="lg:col-span-7">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
              {/* Thumbnail Strip */}
              {galleryImages.length > 1 && (
                <div className="flex flex-row gap-2.5 overflow-x-auto sm:w-20 sm:flex-col sm:overflow-visible">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={img + idx}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className={cn(
                        "relative aspect-[3/4] w-16 shrink-0 overflow-hidden bg-[#F4F3F0] border transition-all cursor-pointer sm:w-full",
                        activeImageIdx === idx
                          ? "border-neutral-950 ring-1 ring-neutral-950"
                          : "border-transparent opacity-70 hover:opacity-100"
                      )}
                    >
                      <Image
                        src={img}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Primary Hero Image with Zoom Trigger */}
              <div className="relative flex-1 aspect-[3/4] overflow-hidden bg-[#F4F3F0] group">
                <Image
                  src={currentImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                />

                {product.badge && (
                  <div className="absolute left-4 top-4 z-10">
                    <Badge variant="light">{product.badge}</Badge>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Zoom product image"
                  className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center bg-white/90 text-neutral-900 backdrop-blur-sm transition-colors hover:bg-neutral-950 hover:text-white cursor-pointer"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>

                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIdx(
                          (prev) =>
                            (prev - 1 + galleryImages.length) %
                            galleryImages.length
                        )
                      }
                      aria-label="Previous image"
                      className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center bg-white/85 text-neutral-900 transition-colors hover:bg-neutral-950 hover:text-white cursor-pointer lg:opacity-0 lg:group-hover:opacity-100"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIdx(
                          (prev) => (prev + 1) % galleryImages.length
                        )
                      }
                      aria-label="Next image"
                      className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center bg-white/85 text-neutral-900 transition-colors hover:bg-neutral-950 hover:text-white cursor-pointer lg:opacity-0 lg:group-hover:opacity-100"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                <div className="absolute bottom-3 left-3 bg-white/90 px-3 py-1.5 backdrop-blur-sm">
                  <p className="text-[10px] font-medium text-neutral-800">
                    {product.modelNote}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Purchase & Spec Column */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                  {product.categoryLabel}
                </span>
                {product.gsm && (
                  <>
                    <span className="text-neutral-300">·</span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-950">
                      {product.gsm}
                    </span>
                  </>
                )}
              </div>

              <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-3xl">
                {product.name}
              </h1>
              <p className="mt-1 text-xs text-neutral-500">
                {product.subtitle}
              </p>

              {/* Pricing */}
              <div className="mt-5 flex items-baseline gap-3 border-b border-neutral-200 pb-5">
                <span className="text-2xl font-semibold text-neutral-950">
                  {formatINR(product.price)}
                </span>
                {product.originalPrice && (
                  <span className="text-base text-neutral-400 line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                )}
                {discount && <Badge variant="sale">Save {discount}%</Badge>}
                <span className="ml-auto text-[10px] uppercase tracking-wider text-neutral-500">
                  Incl. of all taxes
                </span>
              </div>

              {/* Color Selector */}
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-700">
                    Color:{" "}
                    <span className="text-neutral-950">
                      {selectedColor.name}
                    </span>
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2.5">
                  {product.colors.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setSelectedColorIdx(idx);
                        setActiveImageIdx(0);
                      }}
                      aria-label={`Color ${c.name}`}
                      className={cn(
                        "h-8 w-8 rounded-full border transition-all cursor-pointer",
                        selectedColorIdx === idx
                          ? "border-neutral-950 ring-2 ring-neutral-950 ring-offset-2"
                          : "border-neutral-300 hover:scale-105"
                      )}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              {/* Size Selector + Guide */}
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-700">
                    Size: <span className="text-neutral-950">{selectedSize}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-800 underline underline-offset-4 hover:text-neutral-950 cursor-pointer"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    <span>Size Guide</span>
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-6 gap-2">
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
                          "h-11 border text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer",
                          isOOS
                            ? "border-neutral-200 bg-neutral-100 text-neutral-300 line-through cursor-not-allowed"
                            : active
                              ? "border-neutral-950 bg-neutral-950 text-white"
                              : "border-neutral-300 bg-white text-neutral-900 hover:border-neutral-950"
                        )}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-neutral-500">
                  Fit: {product.fit}
                </p>
              </div>

              {/* Quantity & Action CTAs */}
              <div className="mt-6 space-y-3">
                <div className="flex gap-3">
                  {/* Quantity */}
                  <div className="flex h-12 items-center border border-neutral-300">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-full w-10 items-center justify-center text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center text-xs font-semibold">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      aria-label="Increase quantity"
                      className="flex h-full w-10 items-center justify-center text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Add to Bag */}
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleAddToCart}
                    className="h-12 flex-1"
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Added to Bag</span>
                      </>
                    ) : (
                      <span>
                        Add to Cart — {formatINR(product.price * quantity)}
                      </span>
                    )}
                  </Button>
                </div>

                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleBuyNow}
                  className="h-12 w-full"
                >
                  Buy Now · Express Checkout
                </Button>
              </div>

              {/* Fulfillment Strip */}
              <div className="mt-6 grid grid-cols-3 gap-2 border border-neutral-200 bg-[#FAF9F7] p-3.5 text-center">
                <div className="flex flex-col items-center gap-1">
                  <Truck className="h-4 w-4 text-neutral-800" strokeWidth={1.6} />
                  <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-800">
                    24–48h Dispatch
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 border-x border-neutral-200 px-1">
                  <RefreshCw
                    className="h-4 w-4 text-neutral-800"
                    strokeWidth={1.6}
                  />
                  <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-800">
                    7-Day Exchange
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <ShieldCheck
                    className="h-4 w-4 text-neutral-800"
                    strokeWidth={1.6}
                  />
                  <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-800">
                    UPI & COD Ready
                  </span>
                </div>
              </div>

              {/* Detail Accordions */}
              <div className="mt-6 border-t border-neutral-200">
                <AccordionItem title="Description" defaultOpen>
                  <p>{product.description}</p>
                </AccordionItem>

                <AccordionItem title="Fabric & Material Details">
                  <ul className="list-disc space-y-1.5 pl-4">
                    {product.fabricDetails.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                </AccordionItem>

                <AccordionItem title="Wash & Care">
                  <ul className="list-disc space-y-1.5 pl-4">
                    {product.washCare.map((care) => (
                      <li key={care}>{care}</li>
                    ))}
                  </ul>
                </AccordionItem>

                <AccordionItem title="Shipping & Returns">
                  <p>
                    Complimentary Pan-India express shipping on orders above
                    ₹2,999 (₹199 flat rate below). Dispatched from our Lower
                    Parel, Mumbai studio within 24–48 business hours. Enjoy
                    7-day hassle-free size exchanges and returns.
                  </p>
                </AccordionItem>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <section className="mt-16 border-t border-neutral-200 pt-14 lg:mt-24">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                Complete the Uniform
              </p>
              <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-3xl">
                Related Pieces
              </h2>
            </div>
            <Link
              href="/categories/all"
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-950 hover:underline underline-offset-4"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      </div>

      {/* Fullscreen Zoom Modal */}
      <Modal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={`${product.name} Zoom`}
        className="max-w-4xl bg-[#F4F3F0] p-2"
      >
        <div className="relative aspect-[3/4] w-full max-h-[82vh]">
          <Image
            src={currentImage}
            alt={`${product.name} zoomed`}
            fill
            sizes="90vw"
            className="object-contain"
          />
        </div>
      </Modal>

      {/* Size Guide Modal */}
      <Modal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        title="DONKU Size Guide"
        className="max-w-2xl p-6 sm:p-8"
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
          Garment Measurements
        </p>
        <h3 className="mt-1 text-xl font-bold uppercase tracking-tight text-neutral-950">
          {product.categoryLabel} Size Chart
        </h3>
        <p className="mt-3 text-xs leading-relaxed text-neutral-600">
          {sizeGuide.fitNote}
        </p>

        <div className="mt-6 overflow-x-auto border border-neutral-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F3F0] text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-700">
              <tr>
                {sizeGuide.headers.map((h) => (
                  <th key={h} className="px-4 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {sizeGuide.rows.map((row) => (
                <tr key={row.size} className="hover:bg-[#FAF9F7]">
                  <td className="px-4 py-3 font-semibold text-neutral-950">
                    {row.size}
                  </td>
                  <td className="px-4 py-3 text-neutral-700">{row.chest}</td>
                  <td className="px-4 py-3 text-neutral-700">{row.shoulder}</td>
                  <td className="px-4 py-3 text-neutral-700">{row.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
