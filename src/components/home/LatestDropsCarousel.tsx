"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import type { Product } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

interface LatestDropsCarouselProps {
  products: Product[];
}

export function LatestDropsCarousel({ products }: LatestDropsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (direction: "left" | "right") => {
    if (!trackRef.current) return;
    const container = trackRef.current;
    const step = Math.max(280, container.clientWidth * 0.72);
    container.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  return (
    <section className="border-t border-neutral-200/80 bg-[#FAF9F7] py-14 lg:py-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
              Drop 04 · Just Landed
            </p>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-3xl">
              Latest Drops
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/categories/new-arrivals"
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-950 hover:underline underline-offset-4"
            >
              <span>View All Drops</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollByAmount("left")}
                aria-label="Scroll latest drops left"
                className="flex h-9 w-9 items-center justify-center border border-neutral-300 bg-white text-neutral-900 transition-colors hover:border-neutral-950 hover:bg-neutral-950 hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount("right")}
                aria-label="Scroll latest drops right"
                className="flex h-9 w-9 items-center justify-center border border-neutral-300 bg-white text-neutral-900 transition-colors hover:border-neutral-950 hover:bg-neutral-950 hover:text-white cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={trackRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[72%] shrink-0 snap-start sm:w-[44%] md:w-[31%] lg:w-[23.5%]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        <div className="mt-6 sm:hidden">
          <Link
            href="/categories/new-arrivals"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-950 underline underline-offset-4"
          >
            <span>View All New Drops</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
